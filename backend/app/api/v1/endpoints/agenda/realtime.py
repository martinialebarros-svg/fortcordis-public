"""Publicação de alterações e stream de eventos da agenda."""

import asyncio
import json
from datetime import timezone
from queue import Empty
from typing import Optional

from fastapi import Depends, Request
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from starlette.background import BackgroundTask

from app.core.agenda_realtime import agenda_realtime_manager
from app.core.security import get_current_user
from app.db.database import get_db
from app.models.agendamento import Agendamento
from app.models.user import User
from app.services.push_notifications import send_agenda_push_notification

from . import horarios, relacionados


def _notificar_agenda_update(
    db: Session,
    action: str,
    agendamento_id: int,
    data: Optional[dict] = None,
    actor_user_id: Optional[int] = None,
) -> None:
    try:
        agenda_realtime_manager.publish(action=action, agendamento_id=agendamento_id, data=data)
    except Exception as exc:
        print(f"[agenda-realtime] Falha ao publicar evento: {exc}")

    try:
        send_agenda_push_notification(
            db,
            action=action,
            agendamento_id=agendamento_id,
            data=data,
            actor_user_id=actor_user_id,
        )
    except Exception as exc:
        print(f"[agenda-push] Falha ao enviar notificacao push: {exc}")


def _texto_realtime(value: Optional[object]) -> str:
    return str(value or "").strip()


def _montar_payload_realtime(
    *,
    agendamento: Optional[Agendamento] = None,
    related: Optional[dict] = None,
    usuario: Optional[User] = None,
    base: Optional[dict] = None,
) -> dict:
    payload = dict(base or {})

    if agendamento is not None:
        tutor_id_relacionado = relacionados._resolver_tutor_id_relacionado(
            agendamento,
            (related or {}).get("tutor_id_relacionado") if isinstance(related, dict) else None,
        )
        payload.setdefault("status", agendamento.status)
        payload.setdefault("data", agendamento.data)
        payload.setdefault("hora", agendamento.hora)
        payload.setdefault("paciente_id", agendamento.paciente_id)
        payload.setdefault("tutor_id", tutor_id_relacionado)
        payload.setdefault("clinica_id", agendamento.clinica_id)
        payload.setdefault("servico_id", agendamento.servico_id)
        payload.setdefault("origem_atendimento", relacionados._normalizar_origem_atendimento(getattr(agendamento, "origem_atendimento", None)))

    rel = related or {}
    paciente_nome = _texto_realtime(rel.get("paciente_nome")) or _texto_realtime(getattr(agendamento, "paciente", None))
    clinica_nome = _texto_realtime(rel.get("clinica_nome")) or _texto_realtime(getattr(agendamento, "clinica", None))
    servico_nome = _texto_realtime(rel.get("servico_nome")) or _texto_realtime(getattr(agendamento, "servico", None))

    if paciente_nome:
        payload["paciente_nome"] = paciente_nome
        payload.setdefault("paciente", paciente_nome)
    if clinica_nome:
        payload["clinica_nome"] = clinica_nome
        payload.setdefault("clinica", clinica_nome)
    if servico_nome:
        payload["servico_nome"] = servico_nome
        payload.setdefault("servico", servico_nome)

    if usuario is not None:
        nome_usuario = _texto_realtime(usuario.nome)
        if nome_usuario:
            payload["usuario_nome"] = nome_usuario
            payload.setdefault("usuario", nome_usuario)
        if getattr(usuario, "id", None) is not None:
            payload["usuario_id"] = usuario.id

    return payload


async def stream_agenda(
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Canal SSE para atualizacao em tempo real da agenda."""
    # FastAPI 0.104 encerra dependencias yield somente depois do body. O canal
    # pode ficar aberto indefinidamente, mas so precisa do ID ja autorizado.
    user_id = current_user.id
    await asyncio.to_thread(db.close)
    subscriber = agenda_realtime_manager.subscribe()

    async def event_generator():
        connected_payload = {
            "type": "connected",
            "module": "agenda",
            "user_id": user_id,
            "timestamp": horarios._agora(timezone.utc).isoformat(),
        }
        try:
            yield f"event: connected\ndata: {json.dumps(connected_payload, ensure_ascii=False)}\n\n"
            while True:
                if await request.is_disconnected():
                    break

                try:
                    payload = await asyncio.to_thread(subscriber.get, True, 15)
                    yield f"event: agenda_update\ndata: {payload}\n\n"
                except Empty:
                    # keep-alive
                    yield "event: ping\ndata: {}\n\n"
        finally:
            agenda_realtime_manager.unsubscribe(subscriber)

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        # Desconexao durante o envio pode suspender o generator no yield.
        background=BackgroundTask(agenda_realtime_manager.unsubscribe, subscriber),
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )
