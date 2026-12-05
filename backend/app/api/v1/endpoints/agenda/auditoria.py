"""Registro de exceções operacionais e de deslocamento, eventos do funil e leitura de detalhes."""

import json
from datetime import timezone
from typing import Any, Optional

from fastapi import Request
from sqlalchemy.orm import Session

from app.api.v1.endpoints import agenda as agenda_api
from app.models.agendamento import Agendamento
from app.models.user import User

from . import horarios, relacionados
from .constantes import LOCAL_TZ, ORIGEM_ATENDIMENTO_DOMICILIAR


def _registrar_auditoria_excecao_deslocamento(
    *,
    db: Session,
    current_user: User,
    request: Optional[Request],
    agendamento: Agendamento,
    bypass: dict,
    acao_operacional: str,
) -> None:
    """Registra concessao/reuso da excecao de rota na trilha de auditoria."""
    origem = str(bypass.get("origem") or "")
    if origem not in {"confirmacao_admin", "excecao_persistida"}:
        return
    related = relacionados._fetch_related_names(db, agendamento)
    contexto = _contexto_agendamento_auditoria(agendamento, related)
    concedida_em = horarios._coerce_datetime(getattr(agendamento, "excecao_deslocamento_concedida_em", None))
    if origem == "confirmacao_admin":
        acao = "AGENDA_EXCECAO_DESLOCAMENTO_CONCEDIDA"
        descricao = (
            f"Excecao de conflito de rota concedida por admin em '{acao_operacional}' - "
            f"{_descricao_contexto_agendamento(contexto)}"
        )
    else:
        acao = "AGENDA_EXCECAO_DESLOCAMENTO_APLICADA"
        descricao = (
            f"Excecao de conflito de rota previamente concedida aplicada em '{acao_operacional}' - "
            f"{_descricao_contexto_agendamento(contexto)}"
        )
    agenda_api.registrar_auditoria(
        current_user=current_user,
        modulo="agenda",
        entidade="agendamento",
        entidade_id=agendamento.id,
        acao=acao,
        descricao=descricao,
        detalhes={
            "agendamento_id": agendamento.id,
            "acao_operacional": acao_operacional,
            "bloqueio_ignorado": bypass.get("bloqueio"),
            "origem_excecao": origem,
            "motivo": getattr(agendamento, "excecao_deslocamento_motivo", None),
            "concedida_em": concedida_em.isoformat() if concedida_em else None,
            "concedida_por_nome": getattr(agendamento, "excecao_deslocamento_concedida_por_nome", None),
            "clinica_id": agendamento.clinica_id,
            "servico_id": agendamento.servico_id,
            "contexto_agendamento": contexto,
        },
        request=request,
    )


def _contexto_agendamento_auditoria(agendamento: Agendamento, related: Optional[dict] = None) -> dict[str, str]:
    rel = related or {}

    data = str(agendamento.data or "").strip()
    hora = str(agendamento.hora or "").strip()
    if not data or not hora:
        inicio = horarios._to_local_naive(horarios._coerce_datetime(agendamento.inicio))
        if inicio is not None:
            if not data:
                data = inicio.strftime("%Y-%m-%d")
            if not hora:
                hora = inicio.strftime("%H:%M")

    paciente = (str(rel.get("paciente_nome") or agendamento.paciente or "").strip() or "Nao informado")
    tutor = (str(rel.get("tutor_nome") or agendamento.tutor or "").strip() or "Nao informado")
    origem = relacionados._normalizar_origem_atendimento(getattr(agendamento, "origem_atendimento", None))
    clinica_padrao = "Atendimento domiciliar" if origem == ORIGEM_ATENDIMENTO_DOMICILIAR else "Nao informada"
    clinica = (str(rel.get("clinica_nome") or agendamento.clinica or "").strip() or clinica_padrao)

    return {
        "data": data or "-",
        "hora": hora or "-",
        "clinica": clinica,
        "animal": paciente,
        "tutor": tutor,
    }


def _descricao_contexto_agendamento(contexto: dict[str, str]) -> str:
    return (
        f"{contexto.get('data', '-')} {contexto.get('hora', '-')}"
        f" | Clinica: {contexto.get('clinica', 'Nao informada')}"
        f" | Animal: {contexto.get('animal', 'Nao informado')}"
        f" | Tutor: {contexto.get('tutor', 'Nao informado')}"
    )


def _registrar_auditoria_excecao_operacional_concedida(
    *,
    db: Session,
    current_user: User,
    request: Request,
    agendamento: Agendamento,
    related: Optional[dict],
    motivo: str,
) -> None:
    contexto = _contexto_agendamento_auditoria(agendamento, related)
    agenda_api.registrar_auditoria(
        current_user=current_user,
        modulo="agenda",
        entidade="assistente_agendamento",
        entidade_id=agendamento.id,
        acao="ASSISTENTE_AGENDA_EXCECAO_CONCEDIDA",
        descricao=(
            "Excecao operacional concedida por admin para concluir agendamento manual - "
            f"{_descricao_contexto_agendamento(contexto)}"
        ),
        detalhes={
            "motivo": motivo,
            "perfil_usuario": "admin",
            "agendamento_id": agendamento.id,
            "clinica_id": agendamento.clinica_id,
            "servico_id": agendamento.servico_id,
            "contexto_agendamento": contexto,
        },
        request=request,
    )


def _registrar_evento_funil_assistente(
    *,
    current_user: User,
    request: Optional[Request],
    evento: str,
    detalhes: Optional[dict[str, Any]] = None,
) -> None:
    agenda_api.registrar_auditoria(
        current_user=current_user,
        modulo="agenda",
        entidade="assistente_agendamento",
        acao=evento,
        descricao=f"Evento de funil do assistente: {evento}.",
        detalhes=detalhes or {},
        request=request,
    )


def _parse_detalhes_auditoria(raw: Optional[str]) -> dict[str, Any]:
    if not raw:
        return {}
    try:
        value = json.loads(raw)
    except Exception:
        return {}
    return value if isinstance(value, dict) else {}


def _extrair_data_evento_local(value: Any) -> Optional[str]:
    if isinstance(value, agenda_api.datetime):
        dt = value if value.tzinfo else value.replace(tzinfo=timezone.utc)
        return dt.astimezone(LOCAL_TZ).date().isoformat()
    if value is None:
        return None
    raw = str(value).strip()
    if not raw:
        return None
    try:
        dt = agenda_api.datetime.fromisoformat(raw.replace("Z", "+00:00"))
    except ValueError:
        return None
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(LOCAL_TZ).date().isoformat()
