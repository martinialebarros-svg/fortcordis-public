"""Funções de apoio das ações que o assistente de IA propõe e o usuário aprova:
assinaturas e fotografias do estado (snapshot) de agendamentos e registros,
montagem do candidato a agendamento, serialização da ação pendente,
invalidação de uma ação que ficou desatualizada e a mensagem manual de
confirmação do agendamento.

Nenhuma delas é substituída pelos testes nem chama um nome que os testes
substituem em assistente_ia_tools. As ferramentas solicitar_*, as aprovações
_approve_*, _prepare_pending_action, _mark_action_executed e
_validate_appointment_candidate continuam em assistente_ia_tools.py, que
reexporta todos os nomes daqui; o texto de cada função é o mesmo.
"""

from __future__ import annotations

from datetime import datetime, timedelta
from typing import Any, Optional

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.api.v1.endpoints import tutores
from app.models.agendamento import Agendamento
from app.models.assistente_ia import AssistenteIAAcaoPendente
from app.models.clinica import Clinica
from app.models.paciente import Paciente
from app.models.servico import Servico
from app.models.tutor import Tutor
from app.services.assistente_ia_tool_base import (
    LOCAL_TZ,
    _json_dumps,
    _json_loads,
    _resolve_named_record,
    _parse_hhmm,
    _as_local_datetime,
)


def _hhmm(value: Optional[str], *, field_label: str) -> Optional[str]:
    try:
        parsed = _parse_hhmm(value)
    except ValueError as exc:
        raise ValueError(f"{field_label} invalido. Use HH:MM.") from exc
    return parsed.strftime("%H:%M") if parsed is not None else None


def _hhmm_minutes(value: str) -> int:
    parsed = _parse_hhmm(value)
    if parsed is None:
        raise ValueError("Horario nao informado.")
    return parsed.hour * 60 + parsed.minute


def _agenda_exception_signature(arguments: dict[str, Any]) -> tuple[Any, ...]:
    desired = arguments.get("excecao") if isinstance(arguments.get("excecao"), dict) else {}
    return (
        desired.get("data"),
        bool(desired.get("ativo")),
        desired.get("inicio"),
        desired.get("fim"),
        desired.get("motivo"),
    )


def _record_version(record: Any | None) -> dict[str, Any] | None:
    if record is None:
        return None
    updated_at = getattr(record, "updated_at", None)
    return {
        "id": int(record.id),
        "updated_at": updated_at.isoformat() if isinstance(updated_at, datetime) else str(updated_at or ""),
    }


def _contact_numbers(*values: Any) -> list[str]:
    numbers: list[str] = []
    seen: set[str] = set()
    for value in values:
        candidates = value if isinstance(value, list) else [value]
        for candidate in candidates:
            raw = str(candidate or "").strip()
            digits = "".join(char for char in raw if char.isdigit())
            key = digits or raw
            if not raw or not key or key in seen:
                continue
            seen.add(key)
            numbers.append(raw)
    return numbers[:10]


def _resolve_patient_record(
    db: Session,
    requested_name: str,
    *,
    tutor: Optional[Tutor],
) -> tuple[Paciente | None, dict[str, Any] | None]:
    filters = [Paciente.tutor_id == tutor.id] if tutor is not None else None
    patient, error = _resolve_named_record(
        db,
        Paciente,
        requested_name,
        entity_label="paciente",
        filters=filters,
    )
    if not error or not isinstance(error.get("matches"), list):
        return patient, error

    patient_ids = [int(item.get("id") or 0) for item in error["matches"] if int(item.get("id") or 0) > 0]
    rows = db.query(Paciente).filter(Paciente.id.in_(patient_ids)).all() if patient_ids else []
    tutor_ids = {int(row.tutor_id) for row in rows if row.tutor_id}
    tutor_map = {
        int(row.id): str(row.nome or "")
        for row in db.query(Tutor).filter(Tutor.id.in_(tutor_ids)).all()
    } if tutor_ids else {}
    by_id = {int(row.id): row for row in rows}
    enriched = []
    for item in error["matches"]:
        row = by_id.get(int(item.get("id") or 0))
        enriched.append(
            {
                **item,
                "tutor": tutor_map.get(int(row.tutor_id)) if row is not None and row.tutor_id else None,
            }
        )
    return patient, {**error, "matches": enriched}


def _build_appointment_candidate(
    *,
    clinic: Optional[Clinica],
    service: Servico,
    patient: Optional[Paciente],
    tutor: Optional[Tutor],
    appointment_type: str,
    origin: str,
    start: datetime,
    reservation_expires_at: Optional[datetime],
    notes: Optional[str],
) -> Agendamento:
    return Agendamento(
        paciente_id=int(patient.id) if patient is not None else None,
        tutor_id=int(tutor.id) if tutor is not None else None,
        clinica_id=int(clinic.id) if clinic is not None else None,
        servico_id=int(service.id),
        origem_atendimento=origin,
        inicio=start,
        fim=start + timedelta(minutes=max(5, int(service.duracao_minutos or 30))),
        status="Reservado" if appointment_type == "reserva" else "Agendado",
        reserva_expira_em=reservation_expires_at,
        observacoes=str(notes or "").strip() or None,
    )


def _appointment_creation_snapshot(
    *,
    clinic: Optional[Clinica],
    service: Servico,
    patient: Optional[Paciente],
    tutor: Optional[Tutor],
    candidate: Agendamento,
    recipient_type: str,
) -> dict[str, Any]:
    recipient = clinic if recipient_type == "clinica" else tutor
    recipient_numbers = (
        _contact_numbers(getattr(clinic, "whatsapps", None), getattr(clinic, "telefone", None))
        if recipient_type == "clinica"
        else _contact_numbers(getattr(tutor, "whatsapp", None), getattr(tutor, "telefone", None))
    )
    inicio = _as_local_datetime(candidate.inicio)
    fim = _as_local_datetime(candidate.fim)
    expires_at = _as_local_datetime(candidate.reserva_expira_em)
    return {
        "status": str(candidate.status),
        "tipo": "reserva" if str(candidate.status) == "Reservado" else "agendamento",
        "origem_atendimento": str(candidate.origem_atendimento),
        "inicio": inicio.isoformat() if inicio else None,
        "fim": fim.isoformat() if fim else None,
        "reserva_expira_em": expires_at.isoformat() if expires_at else None,
        "clinica_id": int(clinic.id) if clinic is not None else None,
        "clinica_nome": str(clinic.nome) if clinic is not None else None,
        "servico_id": int(service.id),
        "servico_nome": str(service.nome),
        "duracao_minutos": int(service.duracao_minutos or 30),
        "paciente_id": int(patient.id) if patient is not None else None,
        "paciente_nome": str(patient.nome) if patient is not None else None,
        "paciente_primeiro_nome": (
            str(patient.nome or "").strip().split()[0]
            if patient is not None and str(patient.nome or "").strip()
            else None
        ),
        "tutor_id": int(tutor.id) if tutor is not None else None,
        "tutor_nome": str(tutor.nome) if tutor is not None else None,
        "destinatario_mensagem": {
            "tipo": recipient_type,
            "nome": str(getattr(recipient, "nome", None) or "").strip() or None,
            "telefones": recipient_numbers,
        },
        "referencias": {
            "clinica": _record_version(clinic),
            "servico": _record_version(service),
            "paciente": _record_version(patient),
            "tutor": _record_version(tutor),
        },
    }


def _creation_signature(arguments: dict[str, Any]) -> tuple[Any, ...]:
    return (
        arguments.get("tipo"),
        arguments.get("origem_atendimento"),
        arguments.get("clinica_id"),
        arguments.get("servico_id"),
        arguments.get("paciente_id"),
        arguments.get("tutor_id"),
        arguments.get("inicio"),
        arguments.get("destinatario_mensagem"),
        arguments.get("prazo_confirmacao_horas"),
        arguments.get("observacoes"),
    )


def _appointment_snapshot(db: Session, appointment: Agendamento) -> dict[str, Any]:
    clinic = db.query(Clinica).filter(Clinica.id == appointment.clinica_id).first() if appointment.clinica_id else None
    service = db.query(Servico).filter(Servico.id == appointment.servico_id).first() if appointment.servico_id else None
    patient = db.query(Paciente).filter(Paciente.id == appointment.paciente_id).first() if appointment.paciente_id else None
    inicio = _as_local_datetime(appointment.inicio)
    fim = _as_local_datetime(appointment.fim)
    return {
        "agendamento_id": int(appointment.id),
        "inicio": inicio.isoformat() if inicio else None,
        "fim": fim.isoformat() if fim else None,
        "status": str(appointment.status or ""),
        "clinica_id": int(appointment.clinica_id) if appointment.clinica_id else None,
        "clinica_nome": str(clinic.nome) if clinic else str(appointment.clinica or ""),
        "servico_id": int(appointment.servico_id) if appointment.servico_id else None,
        "servico_nome": str(service.nome) if service else str(appointment.servico or ""),
        "paciente_id": int(appointment.paciente_id) if appointment.paciente_id else None,
        "tutor_id": int(getattr(appointment, "tutor_id", 0) or 0) or None,
        "paciente_primeiro_nome": (
            str(patient.nome or "").strip().split()[0]
            if patient and str(patient.nome or "").strip()
            else str(appointment.paciente or "").strip().split()[0]
            if str(appointment.paciente or "").strip()
            else None
        ),
    }


def _snapshot_fingerprint(snapshot: dict[str, Any]) -> tuple[Any, ...]:
    return (
        snapshot.get("agendamento_id"),
        snapshot.get("inicio"),
        snapshot.get("fim"),
        snapshot.get("status"),
        snapshot.get("clinica_id"),
        snapshot.get("servico_id"),
    )


def serialize_pending_action(action: AssistenteIAAcaoPendente) -> dict[str, Any]:
    return {
        "id": str(action.id),
        "conversation_id": str(action.conversa_id),
        "type": str(action.tipo_acao),
        "status": str(action.status),
        "arguments": _json_loads(action.argumentos_json, {}),
        "target": _json_loads(action.alvo_snapshot_json, {}),
        "result": _json_loads(action.resultado_json, None),
        "expires_at": action.expires_at.isoformat() if action.expires_at else None,
        "decided_at": action.decided_at.isoformat() if action.decided_at else None,
        "executed_at": action.executed_at.isoformat() if action.executed_at else None,
        "created_at": action.created_at.isoformat() if action.created_at else None,
    }


def _stored_datetime(value: Any, *, field_label: str) -> datetime:
    raw = str(value or "").strip()
    try:
        parsed = datetime.fromisoformat(raw.replace("Z", "+00:00"))
    except ValueError as exc:
        raise HTTPException(status_code=409, detail=f"{field_label} da acao preparada e invalido.") from exc
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=LOCAL_TZ)
    return parsed.astimezone(LOCAL_TZ)


def _load_creation_records(
    db: Session,
    arguments: dict[str, Any],
) -> tuple[Optional[Clinica], Servico, Optional[Paciente], Optional[Tutor]]:
    clinic_id = int(arguments.get("clinica_id") or 0)
    service_id = int(arguments.get("servico_id") or 0)
    patient_id = int(arguments.get("paciente_id") or 0)
    tutor_id = int(arguments.get("tutor_id") or 0)

    clinic = (
        db.query(Clinica).filter(Clinica.id == clinic_id, Clinica.ativo.in_([True, 1])).first()
        if clinic_id > 0
        else None
    )
    service = (
        db.query(Servico).filter(Servico.id == service_id, Servico.ativo.in_([True, 1])).first()
        if service_id > 0
        else None
    )
    patient = (
        db.query(Paciente).filter(Paciente.id == patient_id, Paciente.ativo.in_([True, 1])).first()
        if patient_id > 0
        else None
    )
    tutor = (
        db.query(Tutor).filter(Tutor.id == tutor_id, tutores._filtro_tutor_ativo()).first()
        if tutor_id > 0
        else None
    )
    if service is None:
        raise HTTPException(status_code=409, detail="O servico da acao preparada nao esta mais ativo.")
    if clinic_id > 0 and clinic is None:
        raise HTTPException(status_code=409, detail="A clinica da acao preparada nao esta mais ativa.")
    if patient_id > 0 and patient is None:
        raise HTTPException(status_code=409, detail="O paciente da acao preparada nao esta mais ativo.")
    if tutor_id > 0 and tutor is None:
        raise HTTPException(status_code=409, detail="O tutor da acao preparada nao esta mais ativo.")
    if patient is not None and tutor is not None and patient.tutor_id and int(patient.tutor_id) != int(tutor.id):
        raise HTTPException(status_code=409, detail="O vinculo entre paciente e tutor mudou depois da solicitacao.")
    return clinic, service, patient, tutor


def _references_snapshot(
    clinic: Optional[Clinica],
    service: Servico,
    patient: Optional[Paciente],
    tutor: Optional[Tutor],
) -> dict[str, Any]:
    return {
        "clinica": _record_version(clinic),
        "servico": _record_version(service),
        "paciente": _record_version(patient),
        "tutor": _record_version(tutor),
    }


def _format_message_date(value: datetime) -> str:
    return value.astimezone(LOCAL_TZ).strftime("%d/%m/%Y")


def _format_message_datetime(value: Optional[datetime]) -> str:
    return value.astimezone(LOCAL_TZ).strftime("%d/%m/%Y às %H:%M") if value is not None else ""


def _build_manual_appointment_message(
    *,
    appointment_type: str,
    start: datetime,
    reservation_expires_at: Optional[datetime],
    service: Servico,
    patient: Optional[Paciente],
    tutor: Optional[Tutor],
    clinic: Optional[Clinica],
) -> str:
    patient_name = str(getattr(patient, "nome", None) or "").strip()
    patient_label = f"{patient_name} ({int(patient.id)})" if patient is not None and patient_name else "Pendente"
    tutor_label = str(getattr(tutor, "nome", None) or "").strip() or "Pendente"
    clinic_label = str(getattr(clinic, "nome", None) or "").strip() or "Pendente"
    title = "*RESERVA DE HORÁRIO* 🐶 🐱" if appointment_type == "reserva" else "*AGENDAMENTO* 🐶 🐱"
    lines = [
        title,
        "",
        "*Médico Veterinário:* Dr Martiniano",
        f"*Atendimento:* {str(service.nome or '').strip() or 'Pendente'}",
        f"*Data:* {_format_message_date(start)}",
        f"*Horário:* {start.astimezone(LOCAL_TZ).strftime('%H:%M')}",
        f"*Paciente:* {patient_label}",
        f"*Tutor:* {tutor_label}",
        "*Especialista:* Cardiologista",
        f"*Clinica:* {clinic_label}",
        "",
    ]
    if appointment_type == "reserva":
        lines.extend(
            [
                f"⚠️ *ATENÇÃO:* Confirme esta reserva até {_format_message_datetime(reservation_expires_at)}.",
                "Sem confirmação até esse prazo, o horário voltará a ficar disponível para outros clientes.",
            ]
        )
    else:
        lines.append("✅ *CONFIRMAÇÃO:* O horário solicitado foi agendado.")
    return "\n".join(lines)


def _invalidate_pending_action(
    db: Session,
    action: AssistenteIAAcaoPendente,
    *,
    now_utc: datetime,
    reason: str,
    detail: str,
) -> None:
    action.status = "invalidated"
    action.decided_at = now_utc
    action.resultado_json = _json_dumps({"ok": False, "reason": reason, "detail": detail})
    db.add(action)
    db.commit()


def _current_appointment_or_invalidate(
    db: Session,
    action: AssistenteIAAcaoPendente,
    *,
    now_utc: datetime,
    snapshot: dict[str, Any],
) -> Agendamento:
    arguments = _json_loads(action.argumentos_json, {})
    appointment_id = int(arguments.get("agendamento_id") or 0)
    appointment = db.query(Agendamento).filter(Agendamento.id == appointment_id).first()
    expected = snapshot.get("before") if isinstance(snapshot.get("before"), dict) else snapshot
    if appointment is None:
        _invalidate_pending_action(
            db,
            action,
            now_utc=now_utc,
            reason="target_missing",
            detail="O agendamento nao existe mais.",
        )
        raise HTTPException(status_code=409, detail="O agendamento nao existe mais; a acao foi invalidada.")
    if _snapshot_fingerprint(_appointment_snapshot(db, appointment)) != _snapshot_fingerprint(expected):
        _invalidate_pending_action(
            db,
            action,
            now_utc=now_utc,
            reason="target_changed",
            detail="O agendamento mudou depois da solicitacao.",
        )
        raise HTTPException(status_code=409, detail="O agendamento mudou. Revise e solicite novamente.")
    return appointment
