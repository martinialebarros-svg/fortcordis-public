"""Histórico clínico e linha do tempo por paciente."""

import re
from collections import defaultdict
from typing import Dict, List, Optional

from fastapi import Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.security import get_current_user
from app.db.database import get_db
from app.models.atendimento_clinico import (
    AlertaClinico,
    AnexoAtendimento,
    AtendimentoClinico,
    EvolucaoClinica,
    PrescricaoClinica,
    PrescricaoItem,
)
from app.models.laudo import Exame, Laudo
from app.models.paciente import Paciente
from app.models.user import User
from app.utils.paciente_idade import dados_idade_paciente

from . import adendos, datas
from . import exames as regras_exames
from . import prescricoes as regras_prescricao


def _resumir_texto_timeline(value: Optional[str], fallback: str) -> str:
    text = (value or "").strip()
    if not text:
        return fallback
    compact = re.sub(r"\s+", " ", text)
    return compact[:140]


def _montar_timeline_paciente(
    db: Session,
    paciente_id: int,
    *,
    limite: int = 12,
    atendimentos_paciente: Optional[List[AtendimentoClinico]] = None,
) -> List[dict]:
    """Limitada ao historico mais recente do paciente - sem isso, um paciente
    cronico com anos de acompanhamento faz esta funcao escanear TODO o
    historico (atendimentos, exames, laudos) a cada chamada, custo que so
    cresce com o tempo de uso do sistema. `atendimentos_paciente` permite
    reaproveitar uma lista ja buscada pelo chamador (historico_paciente ja
    consulta AtendimentoClinico com o mesmo limite) em vez de reconsultar a
    mesma tabela. A ordem de `atendimentos` nao importa para o resultado: os
    eventos de todas as categorias sao reordenados por data ao final, do
    mais recente para o mais antigo (anos e eventos dentro do ano)."""
    atendimentos = (
        atendimentos_paciente
        if atendimentos_paciente is not None
        else db.query(AtendimentoClinico)
        .filter(AtendimentoClinico.paciente_id == paciente_id)
        .order_by(AtendimentoClinico.data_atendimento.desc(), AtendimentoClinico.id.desc())
        .limit(limite)
        .all()
    )
    atendimento_ids = [item.id for item in atendimentos if item.id]

    evolucoes = (
        db.query(EvolucaoClinica)
        .filter(EvolucaoClinica.atendimento_id.in_(atendimento_ids))
        .order_by(EvolucaoClinica.data_evolucao.asc(), EvolucaoClinica.id.asc())
        .all()
        if atendimento_ids
        else []
    )
    anexos = (
        db.query(AnexoAtendimento)
        .filter(AnexoAtendimento.atendimento_id.in_(atendimento_ids))
        .order_by(AnexoAtendimento.created_at.asc(), AnexoAtendimento.id.asc())
        .all()
        if atendimento_ids
        else []
    )
    exames = (
        db.query(Exame)
        .filter(Exame.paciente_id == paciente_id)
        .order_by(Exame.data_solicitacao.desc(), Exame.id.desc())
        .limit(limite)
        .all()
    )
    laudos = (
        db.query(Laudo)
        .filter(Laudo.paciente_id == paciente_id)
        .order_by(Laudo.data_laudo.desc(), Laudo.id.desc())
        .limit(limite)
        .all()
    )

    events: List[dict] = []
    exame_map = {exame.id: exame for exame in exames if exame.id}
    for atendimento in atendimentos:
        data_evento = atendimento.data_atendimento or atendimento.created_at
        if not data_evento:
            continue
        events.append(
            {
                "data": datas._to_iso(data_evento),
                "tipo": "atendimento",
                "titulo": atendimento.diagnostico_principal or atendimento.status or "Atendimento clinico",
                "descricao": _resumir_texto_timeline(
                    atendimento.queixa_principal or atendimento.observacoes,
                    "Registro de atendimento clinico.",
                ),
                "status": atendimento.status or "",
                "referencia_id": atendimento.id,
            }
        )

    for evolucao in evolucoes:
        data_evento = evolucao.data_evolucao or evolucao.created_at
        if not data_evento:
            continue
        # `tipo` continua "evolucao" (a categoria que a UI usa para icone e
        # cor); o que o adendo e vai em `subtipo`, aditivo.
        events.append(
            {
                "data": datas._to_iso(data_evento),
                "tipo": "evolucao",
                "subtipo": adendos._tipo_adendo(evolucao),
                "pos_conclusao": int(getattr(evolucao, "pos_conclusao", 0) or 0),
                "titulo": adendos._titulo_adendo(evolucao),
                "descricao": _resumir_texto_timeline(evolucao.descricao, "Acompanhamento clinico registrado."),
                "status": evolucao.responsavel_nome or "",
                "referencia_id": evolucao.id,
            }
        )

    for exame in exames:
        data_solicitacao = exame.data_solicitacao or exame.created_at
        if data_solicitacao:
            events.append(
                {
                    "data": datas._to_iso(data_solicitacao),
                    "tipo": "exame_solicitado",
                    "titulo": f"Solicitacao: {exame.tipo_exame or 'Exame'}",
                    "descricao": _resumir_texto_timeline(
                        exame.preparo or exame.observacoes,
                        "Exame solicitado para acompanhamento clinico.",
                    ),
                    "status": exame.prioridade or "",
                    "referencia_id": exame.id,
                }
            )

        if exame.resultado or exame.data_resultado or regras_exames._status_exame_concluido(exame.status):
            data_resultado = exame.data_resultado or exame.created_at
            if data_resultado:
                events.append(
                    {
                        "data": datas._to_iso(data_resultado),
                        "tipo": "exame_resultado",
                        "titulo": f"Resultado: {exame.tipo_exame or 'Exame'}",
                        "descricao": _resumir_texto_timeline(
                            exame.resultado or exame.observacoes,
                            "Resultado ou andamento de exame registrado.",
                        ),
                        "status": exame.status or "",
                        "referencia_id": exame.id,
                    }
                )

    for anexo in anexos:
        data_evento = anexo.created_at
        if not data_evento:
            continue
        exam_prefix = ""
        if anexo.exame_id:
            exame = exame_map.get(anexo.exame_id)
            if exame:
                exam_prefix = f"{exame.tipo_exame}: "
        events.append(
            {
                "data": datas._to_iso(data_evento),
                "tipo": "anexo",
                "titulo": "Arquivo anexado",
                "descricao": _resumir_texto_timeline(
                    f"{exam_prefix}{anexo.nome_original or anexo.descricao or anexo.tipo}",
                    "Arquivo clinico anexado ao prontuario.",
                ),
                "status": anexo.tipo or "",
                "referencia_id": anexo.id,
            }
        )

    for laudo in laudos:
        data_evento = laudo.data_laudo or laudo.created_at
        if not data_evento:
            continue
        events.append(
            {
                "data": datas._to_iso(data_evento),
                "tipo": "laudo",
                "titulo": laudo.titulo or laudo.tipo or "Laudo",
                "descricao": _resumir_texto_timeline(laudo.diagnostico or laudo.descricao, "Documento clinico registrado."),
                "status": laudo.status or "",
                "referencia_id": laudo.id,
            }
        )

    grouped: Dict[str, List[dict]] = defaultdict(list)
    for event in sorted(events, key=lambda item: item.get("data") or "", reverse=True):
        year = "Sem data"
        if event.get("data"):
            parsed = datas._parse_datetime(event["data"])
            if parsed:
                year = str(parsed.year)
        grouped[year].append(event)

    anos_reais = sorted((year for year in grouped if year != "Sem data"), reverse=True)
    ordered_years = anos_reais + (["Sem data"] if "Sem data" in grouped else [])
    return [{"ano": year, "eventos": grouped[year]} for year in ordered_years]


# === HISTÃ“RICO DO PACIENTE ===
def historico_paciente(
    paciente_id: int,
    limite: int = 10,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _ = current_user
    paciente = db.query(Paciente).filter(Paciente.id == paciente_id).first()
    if not paciente:
        raise HTTPException(status_code=404, detail="Paciente nao encontrado.")

    # Buscar atendimentos anteriores
    atendimentos = (
        db.query(AtendimentoClinico)
        .filter(AtendimentoClinico.paciente_id == paciente_id)
        .order_by(AtendimentoClinico.data_atendimento.desc(), AtendimentoClinico.id.desc())
        .limit(limite)
        .all()
    )

    # A prescricao pertence ao atendimento, nao ao paciente. Carregar o bloco
    # terapeutico em lote deixa essa separacao explicita para a UI e evita que
    # um retorno precise editar a receita do encontro anterior.
    atendimento_ids = [item.id for item in atendimentos if item.id]
    prescricoes = (
        db.query(PrescricaoClinica)
        .filter(PrescricaoClinica.atendimento_id.in_(atendimento_ids))
        .order_by(PrescricaoClinica.atendimento_id.desc(), PrescricaoClinica.id.desc())
        .all()
        if atendimento_ids
        else []
    )
    prescricoes_por_atendimento: Dict[int, PrescricaoClinica] = {}
    total_receitas_por_atendimento: Dict[int, int] = defaultdict(int)
    for prescricao in prescricoes:
        # O historico mostra a conduta mais recente do encontro: com receitas
        # complementares, e a de maior sequencia. `total_receitas` deixa
        # explicito que existem outras.
        total_receitas_por_atendimento[prescricao.atendimento_id] += 1
        atual = prescricoes_por_atendimento.get(prescricao.atendimento_id)
        if atual is None or regras_prescricao._sequencia_prescricao(prescricao) > regras_prescricao._sequencia_prescricao(atual):
            prescricoes_por_atendimento[prescricao.atendimento_id] = prescricao

    prescricao_ids = [item.id for item in prescricoes_por_atendimento.values() if item.id]
    itens_prescricao = (
        db.query(PrescricaoItem)
        .filter(PrescricaoItem.prescricao_id.in_(prescricao_ids))
        .order_by(PrescricaoItem.prescricao_id.asc(), PrescricaoItem.ordem.asc(), PrescricaoItem.id.asc())
        .all()
        if prescricao_ids
        else []
    )
    itens_por_prescricao: Dict[int, List[dict]] = defaultdict(list)
    for item in itens_prescricao:
        itens_por_prescricao[item.prescricao_id].append(regras_prescricao._map_prescricao_item(item))

    def _prescricao_historica(atendimento_id: int) -> Optional[dict]:
        prescricao = prescricoes_por_atendimento.get(atendimento_id)
        if not prescricao:
            return None
        itens = itens_por_prescricao.get(prescricao.id, [])
        return {
            "id": prescricao.id,
            "sequencia": regras_prescricao._sequencia_prescricao(prescricao),
            "emitida_em": datas._to_operational_iso(prescricao.emitida_em),
            "total_receitas": total_receitas_por_atendimento.get(atendimento_id, 1),
            "orientacoes_gerais": prescricao.orientacoes_gerais or "",
            "retorno_dias": prescricao.retorno_dias,
            "total_itens": len(itens),
            "itens": itens,
            "created_at": datas._to_iso(prescricao.created_at),
            "updated_at": datas._to_iso(prescricao.updated_at),
        }

    # Buscar alertas ativos
    alertas = (
        db.query(AlertaClinico)
        .filter(AlertaClinico.paciente_id == paciente_id, AlertaClinico.ativo == 1)
        .all()
    )

    return {
        "paciente": {
            "id": paciente.id,
            "nome": paciente.nome,
            "especie": paciente.especie or "",
            "raca": paciente.raca or "",
            "peso": paciente.peso_kg,
            "nascimento": paciente.nascimento or None,
            **dados_idade_paciente(paciente),
        },
        "alertas": [
            {
                "id": a.id,
                "tipo": a.tipo,
                "titulo": a.titulo,
                "descricao": a.descricao or "",
                "gravidade": a.gravidade or "media",
            }
            for a in alertas
        ],
        "atendimentos": [
            {
                "id": a.id,
                "data_atendimento": datas._to_operational_iso(a.data_atendimento),
                "status": a.status,
                "queixa_principal": a.queixa_principal or "",
                "diagnostico_principal": a.diagnostico_principal or "",
                "veterinario": a.criado_por_nome or "",
                "peso": a.peso,
                "tem_prescricao": a.id in prescricoes_por_atendimento,
                "prescricao": _prescricao_historica(a.id),
            }
            for a in atendimentos
        ],
        "pesos": [
            {
                "atendimento_id": a.id,
                "data_atendimento": datas._to_operational_iso(a.data_atendimento),
                "peso": a.peso,
            }
            for a in atendimentos
            if a.peso is not None
        ],
        "temperaturas": [
            {
                "atendimento_id": a.id,
                "data_atendimento": datas._to_operational_iso(a.data_atendimento),
                "temperatura": a.temperatura,
            }
            for a in atendimentos
            if a.temperatura is not None
        ],
        "frequencias_cardiacas": [
            {
                "atendimento_id": a.id,
                "data_atendimento": datas._to_operational_iso(a.data_atendimento),
                "frequencia_cardiaca": a.frequencia_cardiaca,
            }
            for a in atendimentos
            if a.frequencia_cardiaca is not None
        ],
        "frequencias_respiratorias": [
            {
                "atendimento_id": a.id,
                "data_atendimento": datas._to_operational_iso(a.data_atendimento),
                "frequencia_respiratoria": a.frequencia_respiratoria,
            }
            for a in atendimentos
            if a.frequencia_respiratoria is not None
        ],
        "timeline": _montar_timeline_paciente(db, paciente_id, limite=limite, atendimentos_paciente=atendimentos),
    }


def timeline_paciente(
    paciente_id: int,
    limite: int = 12,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _ = current_user
    paciente = db.query(Paciente).filter(Paciente.id == paciente_id).first()
    if not paciente:
        raise HTTPException(status_code=404, detail="Paciente nao encontrado.")

    return {
        "paciente": {
            "id": paciente.id,
            "nome": paciente.nome,
            "especie": paciente.especie or "",
            "raca": paciente.raca or "",
        },
        "timeline": _montar_timeline_paciente(db, paciente_id, limite=limite),
    }
