"""Evoluções clínicas, tipos de adendo, anexos associados e registro pós-consulta."""

from collections import defaultdict
from datetime import datetime
from typing import Any, Dict, List, Optional

from fastapi import Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.api.v1.endpoints import atendimento as atendimento_api
from app.core.security import get_current_user
from app.db.database import get_db
from app.models.atendimento_clinico import (
    AnexoAtendimento,
    AtendimentoClinico,
    EvolucaoClinica,
    PrescricaoClinica,
)
from app.models.user import User
from app.schemas.atendimento import AdendoPayload, EvolucaoPayload

from . import arquivos_anexos, conclusao, datas
from .datas import ATENDIMENTO_LOCAL_TZ

# Adendo = o que chega depois do encontro (resultado de exame que o tutor
# mandou dias depois, receita complementar, orientacao). Mora na mesma tabela
# de evolucao clinica: o episodio continua sendo o mesmo atendimento.
ADENDO_TIPOS_CANONICOS = {
    "evolucao",
    "resultado_exame",
    "receita_complementar",
    "orientacao",
}

ADENDO_TIPO_LABELS = {
    "evolucao": "Evolucao clinica",
    "resultado_exame": "Resultado de exame recebido",
    "receita_complementar": "Receita complementar",
    "orientacao": "Orientacao ao tutor",
}


def _normalizar_tipo_adendo(value: Any) -> str:
    token = str(value or "").strip().lower().replace("-", "_").replace(" ", "_")
    if not token:
        return "evolucao"
    if token in ADENDO_TIPOS_CANONICOS:
        return token
    permitidos = ", ".join(sorted(ADENDO_TIPOS_CANONICOS))
    raise HTTPException(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        detail=f"Tipo de adendo invalido. Use um de: {permitidos}.",
    )


def _tipo_adendo(evolucao: EvolucaoClinica) -> str:
    return (getattr(evolucao, "tipo", None) or "evolucao").strip().lower() or "evolucao"


def _titulo_adendo(evolucao: EvolucaoClinica) -> str:
    titulo = (getattr(evolucao, "titulo", None) or "").strip()
    if titulo:
        return titulo
    return ADENDO_TIPO_LABELS.get(_tipo_adendo(evolucao), ADENDO_TIPO_LABELS["evolucao"])


def _serialize_adendo(
    evolucao: EvolucaoClinica,
    *,
    anexos: Optional[List[dict]] = None,
    prescricao_id: Optional[int] = None,
) -> dict:
    return {
        "id": evolucao.id,
        "atendimento_id": evolucao.atendimento_id,
        "tipo": _tipo_adendo(evolucao),
        "titulo": _titulo_adendo(evolucao),
        "descricao": evolucao.descricao or "",
        "sinais_vitais": evolucao.sinais_vitais or "",
        "data_evolucao": datas._to_iso(evolucao.data_evolucao),
        "pos_conclusao": int(getattr(evolucao, "pos_conclusao", 0) or 0),
        "responsavel_id": evolucao.responsavel_id,
        "responsavel_nome": evolucao.responsavel_nome or "",
        "anexos": anexos or [],
        "prescricao_id": prescricao_id,
        "created_at": datas._to_iso(evolucao.created_at),
    }


def _carregar_adendo_do_atendimento(
    db: Session,
    *,
    atendimento_id: int,
    adendo_id: Any,
) -> Optional[EvolucaoClinica]:
    if adendo_id is None:
        return None
    adendo = (
        db.query(EvolucaoClinica)
        .filter(
            EvolucaoClinica.id == int(adendo_id),
            EvolucaoClinica.atendimento_id == atendimento_id,
        )
        .first()
    )
    if not adendo:
        raise HTTPException(status_code=404, detail="Adendo nao encontrado para este atendimento.")
    return adendo


# === EVOLUÃ‡Ã•ES CLÃNICAS ===
def listar_evolucoes(
    atendimento_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _ = current_user
    evolucoes = (
        db.query(EvolucaoClinica)
        .filter(EvolucaoClinica.atendimento_id == atendimento_id)
        .order_by(EvolucaoClinica.data_evolucao.desc())
        .all()
    )
    return {
        "items": [
            {
                "id": e.id,
                "atendimento_id": e.atendimento_id,
                "data_evolucao": datas._to_iso(e.data_evolucao),
                "descricao": e.descricao,
                "sinais_vitais": e.sinais_vitais or "",
                "responsavel_id": e.responsavel_id,
                "responsavel_nome": e.responsavel_nome or "",
                "created_at": datas._to_iso(e.created_at),
            }
            for e in evolucoes
        ]
    }


def criar_evolucao(
    atendimento_id: int,
    payload: EvolucaoPayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    atendimento = db.query(AtendimentoClinico).filter(AtendimentoClinico.id == atendimento_id).first()
    if not atendimento:
        raise HTTPException(status_code=404, detail="Atendimento nao encontrado.")

    evolucao = EvolucaoClinica(
        atendimento_id=atendimento_id,
        descricao=payload.descricao,
        sinais_vitais=payload.sinais_vitais,
        # Mesma derivacao do endpoint de adendo: uma evolucao registrada
        # depois da conclusao e um adendo, independente da rota usada.
        pos_conclusao=1 if conclusao._status_atendimento_concluido(atendimento.status) else 0,
        responsavel_id=current_user.id,
        responsavel_nome=current_user.nome,
    )
    db.add(evolucao)
    db.commit()
    db.refresh(evolucao)

    return {
        "id": evolucao.id,
        "atendimento_id": evolucao.atendimento_id,
        "data_evolucao": datas._to_iso(evolucao.data_evolucao),
        "descricao": evolucao.descricao,
        "sinais_vitais": evolucao.sinais_vitais or "",
        "responsavel_nome": evolucao.responsavel_nome,
    }


def _carregar_adendos_serializados(
    db: Session,
    atendimento_id: int,
    *,
    anexos: Optional[List[AnexoAtendimento]] = None,
) -> List[dict]:
    """Adendos do atendimento com seus anexos e receita vinculada.

    Recebe `anexos` ja carregados quando o chamador tem a lista em maos, para
    nao repetir a consulta (o detalhe do atendimento ja busca todos)."""
    adendos = (
        db.query(EvolucaoClinica)
        .filter(EvolucaoClinica.atendimento_id == atendimento_id)
        .order_by(EvolucaoClinica.data_evolucao.desc(), EvolucaoClinica.id.desc())
        .all()
    )
    if not adendos:
        return []

    adendo_ids = [adendo.id for adendo in adendos if adendo.id]
    if anexos is None:
        anexos = (
            db.query(AnexoAtendimento)
            .filter(AnexoAtendimento.evolucao_id.in_(adendo_ids))
            .order_by(AnexoAtendimento.created_at.desc(), AnexoAtendimento.id.desc())
            .all()
            if adendo_ids
            else []
        )

    anexos_por_adendo: Dict[int, List[dict]] = defaultdict(list)
    for anexo in anexos:
        if getattr(anexo, "evolucao_id", None):
            anexos_por_adendo[anexo.evolucao_id].append(arquivos_anexos._serialize_anexo(anexo))

    prescricao_por_adendo: Dict[int, int] = {}
    if adendo_ids:
        for prescricao_id, adendo_id in (
            db.query(PrescricaoClinica.id, PrescricaoClinica.adendo_id)
            .filter(PrescricaoClinica.adendo_id.in_(adendo_ids))
            .all()
        ):
            prescricao_por_adendo.setdefault(adendo_id, prescricao_id)

    return [
        _serialize_adendo(
            adendo,
            anexos=anexos_por_adendo.get(adendo.id, []),
            prescricao_id=prescricao_por_adendo.get(adendo.id),
        )
        for adendo in adendos
    ]


def listar_adendos(
    atendimento_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _ = current_user
    atendimento = db.query(AtendimentoClinico).filter(AtendimentoClinico.id == atendimento_id).first()
    if not atendimento:
        raise HTTPException(status_code=404, detail="Atendimento nao encontrado.")
    return {"items": _carregar_adendos_serializados(db, atendimento_id)}


def criar_adendo(
    atendimento_id: int,
    payload: AdendoPayload,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Registra o que chega depois do encontro, dentro do mesmo atendimento.

    Nao gera ordem de servico e nao altera o status do atendimento nem o da
    Agenda: o adendo e continuidade do atendimento original, ja faturado."""
    atendimento = db.query(AtendimentoClinico).filter(AtendimentoClinico.id == atendimento_id).first()
    if not atendimento:
        raise HTTPException(status_code=404, detail="Atendimento nao encontrado.")

    tipo = _normalizar_tipo_adendo(payload.tipo)
    pos_conclusao = 1 if conclusao._status_atendimento_concluido(atendimento.status) else 0
    data_evolucao = datas._parse_datetime(payload.data_evolucao) or datetime.now(ATENDIMENTO_LOCAL_TZ)

    adendo = EvolucaoClinica(
        atendimento_id=atendimento.id,
        data_evolucao=data_evolucao,
        tipo=tipo,
        titulo=(payload.titulo or "").strip() or None,
        pos_conclusao=pos_conclusao,
        descricao=(payload.descricao or "").strip(),
        sinais_vitais=payload.sinais_vitais,
        responsavel_id=current_user.id,
        responsavel_nome=current_user.nome,
    )
    db.add(adendo)
    db.commit()
    db.refresh(adendo)

    if pos_conclusao:
        atendimento_api.registrar_auditoria(
            current_user=current_user,
            modulo="atendimento",
            entidade="evolucao_clinica",
            entidade_id=adendo.id,
            acao="CRIAR_ADENDO_POS_CONCLUSAO",
            descricao=(
                f"Adendo '{_titulo_adendo(adendo)}' registrado no atendimento "
                f"#{atendimento.id}, ja concluido."
            ),
            detalhes={
                "atendimento_id": atendimento.id,
                "paciente_id": atendimento.paciente_id,
                "tipo": tipo,
            },
            request=request,
        )

    return {"adendo": _serialize_adendo(adendo)}
