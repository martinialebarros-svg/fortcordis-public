"""Identificação de paciente, clínica e tutor, origem, status e campos desnormalizados."""

from typing import Optional

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models.agendamento import Agendamento
from app.models.clinica import Clinica
from app.models.paciente import Paciente
from app.models.servico import Servico
from app.models.tutor import Tutor

from .constantes import (
    AGENDA_STATUS_NAO_ANCORA,
    AGENDA_STATUS_PERMITIDOS,
    ORIGEM_ATENDIMENTO_DOMICILIAR,
    ORIGEM_ATENDIMENTO_PADRAO,
    ORIGENS_ATENDIMENTO_PERMITIDAS,
)


def _normalizar_origem_atendimento(value: Optional[str]) -> str:
    raw = str(value or "").strip().lower()
    if not raw:
        return ORIGEM_ATENDIMENTO_PADRAO
    aliases = {
        "clinica": ORIGEM_ATENDIMENTO_PADRAO,
        "clinica_parceira": ORIGEM_ATENDIMENTO_PADRAO,
        "parceira": ORIGEM_ATENDIMENTO_PADRAO,
        "domiciliar": ORIGEM_ATENDIMENTO_DOMICILIAR,
    }
    origem = aliases.get(raw, raw)
    if origem not in ORIGENS_ATENDIMENTO_PERMITIDAS:
        raise HTTPException(
            status_code=422,
            detail="Origem de atendimento invalida. Use clinica_parceira ou domiciliar.",
        )
    return origem


def _resolver_tutor_agendamento(db: Session, agendamento: Agendamento) -> Optional[Tutor]:
    tutor_id = int(getattr(agendamento, "tutor_id", 0) or 0)
    if tutor_id > 0:
        tutor = db.query(Tutor).filter(Tutor.id == tutor_id).first()
        if tutor:
            return tutor

    paciente_id = int(getattr(agendamento, "paciente_id", 0) or 0)
    if paciente_id <= 0:
        return None
    paciente = db.query(Paciente).filter(Paciente.id == paciente_id).first()
    if not paciente or not paciente.tutor_id:
        return None
    tutor = db.query(Tutor).filter(Tutor.id == paciente.tutor_id).first()
    if tutor and tutor_id <= 0:
        agendamento.tutor_id = tutor.id
    return tutor


def _resolver_tutor_id_relacionado(
    agendamento: Agendamento,
    tutor_id_relacionado: Optional[int] = None,
) -> Optional[int]:
    try:
        tutor_id_atual = int(getattr(agendamento, "tutor_id", 0) or 0)
    except (TypeError, ValueError):
        tutor_id_atual = 0
    if tutor_id_atual > 0:
        return tutor_id_atual

    try:
        tutor_id_fallback = int(tutor_id_relacionado or 0)
    except (TypeError, ValueError):
        tutor_id_fallback = 0
    if tutor_id_fallback > 0:
        agendamento.tutor_id = tutor_id_fallback
        return tutor_id_fallback
    return None


def _status_conta_como_ancora(status_value: Optional[str]) -> bool:
    status = str(status_value or "").strip() or "Agendado"
    return status not in AGENDA_STATUS_NAO_ANCORA


def _fetch_related_names(db: Session, agendamento: Agendamento) -> dict:
    paciente_nome = None
    tutor_nome = None
    tutor_telefone = None
    tutor_id_relacionado = None
    clinica_nome = None
    servico_nome = None

    tutor = None
    if agendamento.paciente_id:
        paciente = db.query(Paciente).filter(Paciente.id == agendamento.paciente_id).first()
        if paciente:
            paciente_nome = paciente.nome
            if paciente.tutor_id:
                tutor_id_relacionado = int(paciente.tutor_id)
                tutor = db.query(Tutor).filter(Tutor.id == paciente.tutor_id).first()
                if tutor:
                    tutor_id_relacionado = tutor.id
                    agendamento.tutor_id = _resolver_tutor_id_relacionado(agendamento, tutor.id)
                    tutor_nome = tutor.nome
                    tutor_telefone = tutor.telefone

    if tutor is None:
        tutor = _resolver_tutor_agendamento(db, agendamento)
        if tutor:
            tutor_id_relacionado = tutor.id
            tutor_nome = tutor.nome
            tutor_telefone = tutor.telefone

    if agendamento.clinica_id:
        clinica = db.query(Clinica).filter(Clinica.id == agendamento.clinica_id).first()
        if clinica:
            clinica_nome = clinica.nome

    if agendamento.servico_id:
        servico = db.query(Servico).filter(Servico.id == agendamento.servico_id).first()
        if servico:
            servico_nome = servico.nome

    return {
        "paciente_nome": paciente_nome,
        "tutor_nome": tutor_nome,
        "tutor_telefone": tutor_telefone,
        "tutor_id_relacionado": _resolver_tutor_id_relacionado(agendamento, tutor_id_relacionado),
        "clinica_nome": clinica_nome,
        "servico_nome": servico_nome,
    }


def _sync_denormalized_fields(agendamento: Agendamento, related: dict) -> None:
    paciente_nome = related.get("paciente_nome")
    tutor_nome = related.get("tutor_nome")
    tutor_telefone = related.get("tutor_telefone")
    clinica_nome = related.get("clinica_nome")
    servico_nome = related.get("servico_nome")

    if paciente_nome:
        agendamento.paciente = paciente_nome
    if tutor_nome:
        agendamento.tutor = tutor_nome
    if tutor_telefone:
        agendamento.telefone = tutor_telefone
    origem = _normalizar_origem_atendimento(getattr(agendamento, "origem_atendimento", None))

    if clinica_nome:
        agendamento.clinica = clinica_nome
    elif origem == ORIGEM_ATENDIMENTO_DOMICILIAR:
        agendamento.clinica = "Atendimento domiciliar"
    if servico_nome:
        agendamento.servico = servico_nome


def _validar_paciente_tutor_para_status(
    db: Session,
    agendamento: Agendamento,
    *,
    status_destino: Optional[str] = None,
    related: Optional[dict] = None,
) -> None:
    status_alvo = (status_destino or agendamento.status or "").strip() or "Agendado"
    if status_alvo in {"Reservado", "Cancelado"}:
        return

    rel = related or _fetch_related_names(db, agendamento)
    paciente_id_valido = bool(agendamento.paciente_id)
    paciente_nome = str(rel.get("paciente_nome") or agendamento.paciente or "").strip()
    tutor_nome = str(rel.get("tutor_nome") or agendamento.tutor or "").strip()

    if not paciente_id_valido or not paciente_nome:
        raise HTTPException(
            status_code=422,
            detail="Para este status, o campo paciente deve estar preenchido.",
        )

    if not tutor_nome:
        raise HTTPException(
            status_code=422,
            detail="Para este status, o campo tutor deve estar preenchido.",
        )


def _normalizar_status_agendamento(status_value: Optional[str], fallback: str = "Agendado") -> str:
    status_norm = (status_value or fallback or "Agendado").strip() or "Agendado"
    if status_norm not in AGENDA_STATUS_PERMITIDOS:
        raise HTTPException(
            status_code=400,
            detail=f"Status invalido. Use: {', '.join(AGENDA_STATUS_PERMITIDOS)}",
        )
    return status_norm
