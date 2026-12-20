"""Listagem, detalhe clínico, histórico de edições e contexto do agendamento."""

from collections import defaultdict
from typing import Dict, List, Optional

from fastapi import Depends, HTTPException, Query
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from app.api.v1.endpoints import atendimento as atendimento_api
from app.core.security import get_current_user
from app.db.database import get_db
from app.models.agendamento import Agendamento
from app.models.atendimento_clinico import (
    AnexoAtendimento,
    AtendimentoClinico,
    DocumentoAtendimento,
    EvolucaoClinica,
    Medicamento,
    PrescricaoClinica,
    PrescricaoItem,
)
from app.models.clinica import Clinica
from app.models.laudo import Exame
from app.models.paciente import Paciente
from app.models.tutor import Tutor
from app.models.user import User
from app.services.atendimento.document_crud_service import (
    serializar_documento_atendimento as serializar_documento_atendimento_service,
)
from app.services.atendimento.edit_history_service import listar_historico_edicoes

from . import (
    adendos,
    arquivos_anexos,
    conclusao,
    datas,
)
from . import (
    exames as regras_exames,
)
from . import (
    medicamentos as banco_medicamentos,
)
from . import (
    prescricoes as regras_prescricao,
)


def _montar_detalhe_atendimento(
    db: Session,
    atendimento: AtendimentoClinico,
) -> dict:
    paciente = db.query(Paciente).filter(Paciente.id == atendimento.paciente_id).first()
    tutor = None
    if atendimento.tutor_id:
        tutor = db.query(Tutor).filter(Tutor.id == atendimento.tutor_id).first()
    clinica = None
    if atendimento.clinica_id:
        clinica = db.query(Clinica).filter(Clinica.id == atendimento.clinica_id).first()

    exames = (
        db.query(Exame)
        .filter(Exame.atendimento_id == atendimento.id)
        .order_by(Exame.id.asc())
        .all()
    )
    historico_por_exame = regras_exames._map_ajustes_por_exame(db, [exame.id for exame in exames if exame.id])

    # Um atendimento pode ter varias receitas (a do dia + complementares dos
    # adendos). Tudo carregado em consultas agregadas por atendimento, e nao
    # por receita, para nao reintroduzir N+1 no detalhe.
    prescricoes = (
        db.query(PrescricaoClinica)
        .filter(PrescricaoClinica.atendimento_id == atendimento.id)
        .order_by(PrescricaoClinica.sequencia.asc(), PrescricaoClinica.id.asc())
        .all()
    )
    prescricao_ids = [item.id for item in prescricoes if item.id]
    itens_prescricao = (
        db.query(PrescricaoItem)
        .filter(PrescricaoItem.prescricao_id.in_(prescricao_ids))
        .order_by(
            PrescricaoItem.prescricao_id.asc(),
            PrescricaoItem.ordem.asc(),
            PrescricaoItem.id.asc(),
        )
        .all()
        if prescricao_ids
        else []
    )
    historico_por_item = regras_prescricao._map_ajustes_por_item(
        db, [item.id for item in itens_prescricao if item.id]
    )
    medicamentos_ids = [item.medicamento_id for item in itens_prescricao if item.medicamento_id]
    medicamentos = (
        db.query(Medicamento).filter(Medicamento.id.in_(medicamentos_ids)).all()
        if medicamentos_ids
        else []
    )
    medicamentos_map = {med.id: banco_medicamentos._serialize_medicamento(med) for med in medicamentos}

    itens_por_prescricao: Dict[int, List[dict]] = defaultdict(list)
    for item in itens_prescricao:
        mapped_item = regras_prescricao._map_prescricao_item(item)
        mapped_item["historico_ajustes"] = historico_por_item.get(item.id, [])
        itens_por_prescricao[item.prescricao_id].append(mapped_item)

    peso_referencia_prescricao = regras_prescricao._resolver_peso_referencia(atendimento, paciente)
    prescricoes_dict = [
        regras_prescricao._montar_prescricao_dict(
            db,
            item,
            itens_por_prescricao.get(item.id, []),
            peso_referencia=peso_referencia_prescricao,
            medicamentos_map=medicamentos_map,
        )
        for item in prescricoes
    ]
    # Ordenado por sequencia: a primeira e a receita do dia da consulta, que e
    # o que a chave legada `prescricao` continua expondo.
    prescricao_dict = prescricoes_dict[0] if prescricoes_dict else None

    # Buscar evoluÃ§Ãµes
    evolucoes = (
        db.query(EvolucaoClinica)
        .filter(EvolucaoClinica.atendimento_id == atendimento.id)
        .order_by(EvolucaoClinica.data_evolucao.desc())
        .all()
    )

    # Buscar anexos
    anexos = (
        db.query(AnexoAtendimento)
        .filter(AnexoAtendimento.atendimento_id == atendimento.id)
        .order_by(AnexoAtendimento.created_at.desc())
        .all()
    )
    anexos_por_exame: Dict[int, List[dict]] = defaultdict(list)
    for anexo in anexos:
        if anexo.exame_id:
            anexos_por_exame[anexo.exame_id].append(arquivos_anexos._serialize_anexo(anexo))

    documentos = (
        db.query(DocumentoAtendimento)
        .filter(DocumentoAtendimento.atendimento_id == atendimento.id)
        .order_by(DocumentoAtendimento.updated_at.desc(), DocumentoAtendimento.created_at.desc(), DocumentoAtendimento.id.desc())
        .all()
    )

    return {
        "id": atendimento.id,
        "paciente_id": atendimento.paciente_id,
        "tutor_id": atendimento.tutor_id,
        "clinica_id": atendimento.clinica_id,
        "cirurgiao_id": atendimento.cirurgiao_id,
        "anestesista_id": atendimento.anestesista_id,
        "agendamento_id": atendimento.agendamento_id,
        "veterinario_id": atendimento.veterinario_id,
        "especie": atendimento.especie or "",
        "data_atendimento": datas._to_operational_iso(atendimento.data_atendimento),
        "status": atendimento.status,
        # Triagem
        "triagem": {
            "peso": atendimento.peso,
            "temperatura": atendimento.temperatura,
            "frequencia_cardiaca": atendimento.frequencia_cardiaca,
            "frequencia_respiratoria": atendimento.frequencia_respiratoria,
            "pressao_arterial": atendimento.pressao_arterial or "",
            "saturacao_oxigenio": atendimento.saturacao_oxigenio,
            "escore_condicion_corpo": atendimento.escore_condicion_corpo,
            "mucosas": atendimento.mucosas or "",
            "hidratacao": atendimento.hidratacao or "",
            "triagem_observacoes": atendimento.triagem_observacoes or "",
        },
        "triagem_concluida": atendimento.triagem_concluida or 0,
        "consulta_concluida": atendimento.consulta_concluida or 0,
        # Consulta
        "queixa_principal": atendimento.queixa_principal or "",
        "anamnese": atendimento.anamnese or "",
        "exame_fisico": atendimento.exame_fisico or "",
        "dados_clinicos": atendimento.dados_clinicos or "",
        # DiagnÃ³sticos
        "diagnostico_principal": atendimento.diagnostico_principal or "",
        "diagnostico_secundario": atendimento.diagnostico_secundario or "",
        "diagnostico_diferencial": atendimento.diagnostico_diferencial or "",
        "diagnostico": atendimento.diagnostico_principal or "",  # Compatibilidade
        "prognostico": atendimento.prognostico or "",
        # Tratamento
        "plano_terapeutico": atendimento.plano_terapeutico or "",
        # Retorno
        "retorno_recomendado": atendimento.retorno_recomendado or "",
        "motivo_retorno": atendimento.motivo_retorno or "",
        "observacoes": atendimento.observacoes or "",
        # Metadados
        "created_at": datas._to_iso(atendimento.created_at),
        "updated_at": datas._to_iso(atendimento.updated_at),
        "criado_por_id": atendimento.criado_por_id,
        "criado_por_nome": atendimento.criado_por_nome,
        # Relacionamentos
        "paciente_nome": paciente.nome if paciente else "",
        "tutor_nome": tutor.nome if tutor else "",
        "clinica_nome": clinica.nome if clinica else "",
        "peso_referencia_kg": regras_prescricao._resolver_peso_referencia(atendimento, paciente),
        # Extras
        "exames": [
            {
                **regras_exames._map_exame(exame),
                "anexos_resultado": anexos_por_exame.get(exame.id, []),
                "historico_ajustes": historico_por_exame.get(exame.id, []),
            }
            for exame in exames
        ],
        "prescricao": prescricao_dict,
        "prescricoes": prescricoes_dict,
        "adendos": adendos._carregar_adendos_serializados(db, atendimento.id, anexos=anexos),
        "evolucoes": [
            {
                "id": e.id,
                "data_evolucao": datas._to_iso(e.data_evolucao),
                "descricao": e.descricao,
                "sinais_vitais": e.sinais_vitais or "",
                "responsavel_nome": e.responsavel_nome or "",
            }
            for e in evolucoes
        ],
        "anexos": [arquivos_anexos._serialize_anexo(a) for a in anexos],
        "documentos": [serializar_documento_atendimento_service(documento) for documento in documentos],
    }


def listar_atendimentos(
    data_inicio: Optional[str] = None,
    data_fim: Optional[str] = None,
    paciente_id: Optional[int] = None,
    clinica_id: Optional[int] = None,
    agendamento_id: Optional[int] = None,
    status: Optional[str] = None,
    documentacao_incompleta: Optional[bool] = None,
    search: Optional[str] = None,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _ = current_user
    query = (
        db.query(
            AtendimentoClinico,
            Paciente.nome.label("paciente_nome"),
            Tutor.nome.label("tutor_nome"),
            Clinica.nome.label("clinica_nome"),
        )
        .outerjoin(Paciente, AtendimentoClinico.paciente_id == Paciente.id)
        .outerjoin(Tutor, AtendimentoClinico.tutor_id == Tutor.id)
        .outerjoin(Clinica, AtendimentoClinico.clinica_id == Clinica.id)
    )

    dt_inicio = datas._parse_datetime(data_inicio)
    dt_fim = datas._parse_datetime(data_fim)
    if dt_inicio:
        query = query.filter(AtendimentoClinico.data_atendimento >= dt_inicio)
    if dt_fim:
        query = query.filter(AtendimentoClinico.data_atendimento <= dt_fim)
    if paciente_id:
        query = query.filter(AtendimentoClinico.paciente_id == paciente_id)
    if clinica_id:
        query = query.filter(AtendimentoClinico.clinica_id == clinica_id)
    if agendamento_id:
        query = query.filter(AtendimentoClinico.agendamento_id == agendamento_id)
    if status:
        query = query.filter(AtendimentoClinico.status == status)
    if documentacao_incompleta:
        # So faz sentido sinalizar retrabalho pendente em prontuario ja
        # fechado; um atendimento aberto naturalmente tem campos vazios.
        query = query.filter(AtendimentoClinico.status == "Concluido")
        query = query.filter(conclusao._condicao_sql_documentacao_incompleta())
    if search:
        termo = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Paciente.nome.ilike(termo),
                Tutor.nome.ilike(termo),
                Clinica.nome.ilike(termo),
                AtendimentoClinico.diagnostico_principal.ilike(termo),
                AtendimentoClinico.diagnostico_secundario.ilike(termo),
                AtendimentoClinico.diagnostico_diferencial.ilike(termo),
                AtendimentoClinico.queixa_principal.ilike(termo),
            )
        )

    total = query.count()
    rows = (
        query.order_by(
            AtendimentoClinico.data_atendimento.desc(),
            AtendimentoClinico.id.desc(),
        )
        .offset(skip)
        .limit(limit)
        .all()
    )

    atendimento_ids = [atendimento.id for atendimento, *_ in rows]
    exames_por_atendimento: Dict[int, int] = {}
    prescricoes_atendimento_ids = set()
    if atendimento_ids:
        exames_por_atendimento = {
            int(atendimento_id): int(total_exames)
            for atendimento_id, total_exames in (
                db.query(
                    Exame.atendimento_id,
                    func.count(Exame.id),
                )
                .filter(Exame.atendimento_id.in_(atendimento_ids))
                .group_by(Exame.atendimento_id)
                .all()
            )
            if atendimento_id is not None
        }
        prescricoes_atendimento_ids = {
            int(atendimento_id)
            for atendimento_id, in (
                db.query(PrescricaoClinica.atendimento_id)
                .filter(PrescricaoClinica.atendimento_id.in_(atendimento_ids))
                .distinct()
                .all()
            )
            if atendimento_id is not None
        }

    items = []
    for atendimento, paciente_nome, tutor_nome, clinica_nome in rows:
        total_exames = exames_por_atendimento.get(atendimento.id, 0)
        prescricao_existe = atendimento.id in prescricoes_atendimento_ids
        # So sinaliza retrabalho pendente para prontuario ja fechado; um
        # atendimento ainda aberto tem campos vazios por natureza.
        pendencias_documentacao = (
            conclusao._calcular_pendencias_documentacao(
                queixa_principal=atendimento.queixa_principal,
                anamnese=atendimento.anamnese,
                exame_fisico=atendimento.exame_fisico,
                dados_clinicos=atendimento.dados_clinicos,
                diagnostico_principal=atendimento.diagnostico_principal,
                diagnostico_secundario=atendimento.diagnostico_secundario,
                diagnostico_diferencial=atendimento.diagnostico_diferencial,
                plano_terapeutico=atendimento.plano_terapeutico,
            )
            if conclusao._status_atendimento_concluido(atendimento.status)
            else []
        )
        items.append(
            {
                "id": atendimento.id,
                "paciente_id": atendimento.paciente_id,
                "especie": atendimento.especie or "",
                "clinica_id": atendimento.clinica_id,
                "agendamento_id": atendimento.agendamento_id,
                "data_atendimento": datas._to_operational_iso(atendimento.data_atendimento),
                "status": atendimento.status,
                "queixa_principal": atendimento.queixa_principal or "",
                "diagnostico": atendimento.diagnostico_principal or "",
                "paciente_nome": paciente_nome or "",
                "tutor_nome": tutor_nome or "",
                "clinica_nome": clinica_nome or "",
                "total_exames": total_exames,
                "tem_prescricao": prescricao_existe,
                "documentacao_pendencias": pendencias_documentacao,
                "created_at": datas._to_iso(atendimento.created_at),
            }
        )

    return {"total": total, "items": items}


def obter_historico_edicoes_atendimento(
    atendimento_id: int,
    documento_id: Optional[int] = Query(default=None, ge=1),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=50, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # A mesma dependencia e matriz de acesso do prontuario; nunca expoe a
    # auditoria global, IPs ou dados de outros atendimentos.
    return listar_historico_edicoes(db, atendimento_id, documento_id=documento_id, skip=skip, limit=limit)


def obter_contexto_agendamento(
    agendamento_id: int = Query(..., ge=1),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _ = current_user
    agendamento = db.query(Agendamento).filter(Agendamento.id == agendamento_id).first()
    if not agendamento:
        raise HTTPException(status_code=404, detail="Agendamento nao encontrado.")

    paciente = db.query(Paciente).filter(Paciente.id == agendamento.paciente_id).first() if agendamento.paciente_id else None
    tutor = db.query(Tutor).filter(Tutor.id == paciente.tutor_id).first() if paciente and paciente.tutor_id else None
    clinica = db.query(Clinica).filter(Clinica.id == agendamento.clinica_id).first() if agendamento.clinica_id else None

    return {
        "agendamento_id": agendamento.id,
        "paciente_id": agendamento.paciente_id,
        "especie": (paciente.especie or "").strip() if paciente else "",
        "paciente_nome": paciente.nome if paciente else (agendamento.paciente or ""),
        "tutor_id": tutor.id if tutor else None,
        "tutor_nome": tutor.nome if tutor else (agendamento.tutor or ""),
        "clinica_id": agendamento.clinica_id,
        "clinica_nome": clinica.nome if clinica else (agendamento.clinica or ""),
        "inicio": datas._to_operational_iso(agendamento.inicio),
        "status": agendamento.status,
    }


def obter_atendimento(
    atendimento_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _ = current_user
    atendimento = db.query(AtendimentoClinico).filter(AtendimentoClinico.id == atendimento_id).first()
    if not atendimento:
        raise HTTPException(status_code=404, detail="Atendimento nao encontrado.")
    return atendimento_api._montar_detalhe_atendimento(db, atendimento)
