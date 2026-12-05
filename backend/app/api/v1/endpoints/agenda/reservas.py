"""Expiração, prazo de reabilitação e confirmação de reativação de reservas."""

from datetime import datetime, timedelta
from typing import Optional

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models.agendamento import Agendamento

from . import horarios
from .constantes import (
    AGENDA_STATUS_BLOQUEIAM_SLOT,
    LOCAL_TZ,
    MARGEM_MINIMA_PRAZO_RESERVA_MIN,
    PRAZO_REABILITACAO_RESERVA_HORAS_PADRAO,
)


def _expirar_reservas_vencidas(db: Session) -> int:
    agora_local = horarios._agora(LOCAL_TZ).replace(tzinfo=None)
    reservas = (
        db.query(Agendamento)
        .filter(Agendamento.status == "Reservado")
        .filter(Agendamento.reserva_expira_em.isnot(None))
        .all()
    )
    expiradas = 0
    for reserva in reservas:
        prazo_local = horarios._to_local_naive(horarios._coerce_datetime(reserva.reserva_expira_em))
        if prazo_local is None or prazo_local > agora_local:
            continue
        reserva.status = "Expirado"
        reserva.atualizado_em = horarios._agora()
        reserva.updated_at = horarios._agora()
        expiradas += 1
    if expiradas:
        db.flush()
    return expiradas


def _calcular_prazo_reabilitacao_reserva(
    agendamento: Agendamento,
    *,
    horas: Optional[float] = None,
    prazo_explicito: Optional[datetime] = None,
) -> tuple[datetime, bool]:
    """Resolve o novo prazo de confirmacao ao reabilitar uma reserva expirada.

    Devolve o prazo em horario local (naive, como o resto do modulo persiste) e
    se ele precisou ser encurtado para terminar antes do horario reservado.
    """
    agora_local = horarios._agora(LOCAL_TZ).replace(tzinfo=None, second=0, microsecond=0)
    inicio_local = horarios._to_local_naive(horarios._coerce_datetime(agendamento.inicio))
    if inicio_local is None:
        raise HTTPException(
            status_code=422,
            detail="Horario de inicio invalido para reabilitar a reserva.",
        )

    limite_local = (
        inicio_local - timedelta(minutes=MARGEM_MINIMA_PRAZO_RESERVA_MIN)
    ).replace(second=0, microsecond=0)
    if limite_local <= agora_local:
        raise HTTPException(
            status_code=409,
            detail=(
                "Este horario esta proximo demais (ou ja passou) para uma nova reserva. "
                "Agende direto com os dados do paciente ou escolha outro horario."
            ),
        )

    if prazo_explicito is not None:
        prazo_local = horarios._to_local_naive(horarios._coerce_datetime(prazo_explicito))
        if prazo_local is None:
            raise HTTPException(status_code=422, detail="Prazo de confirmacao invalido.")
        return prazo_local.replace(second=0, microsecond=0), False

    horas_pedidas = horas if horas is not None else PRAZO_REABILITACAO_RESERVA_HORAS_PADRAO
    prazo_local = (agora_local + timedelta(hours=float(horas_pedidas))).replace(
        second=0, microsecond=0
    )
    if prazo_local <= limite_local:
        return prazo_local, False
    return limite_local, True


def _status_efetivo_agendamento(agendamento: Agendamento) -> str:
    status_atual = str(agendamento.status or "").strip() or "Agendado"
    if status_atual != "Reservado":
        return status_atual
    prazo_local = horarios._to_local_naive(horarios._coerce_datetime(getattr(agendamento, "reserva_expira_em", None)))
    if prazo_local is None:
        return status_atual
    agora_local = horarios._agora(LOCAL_TZ).replace(tzinfo=None)
    return "Expirado" if prazo_local <= agora_local else status_atual


def _validar_prazo_reserva(agendamento: Agendamento) -> None:
    if str(agendamento.status or "").strip() != "Reservado":
        return
    prazo = horarios._to_local_naive(horarios._coerce_datetime(getattr(agendamento, "reserva_expira_em", None)))
    if prazo is None:
        return
    inicio = horarios._to_local_naive(horarios._coerce_datetime(agendamento.inicio))
    agora_local = horarios._agora(LOCAL_TZ).replace(tzinfo=None)
    if prazo <= agora_local:
        raise HTTPException(status_code=422, detail="O prazo de confirmacao da reserva deve estar no futuro.")
    if inicio is not None and prazo >= inicio:
        raise HTTPException(
            status_code=422,
            detail="O prazo de confirmacao deve ser anterior ao horario reservado.",
        )


def _exigir_confirmacao_reativacao_reserva_expirada(
    *,
    status_anterior: str,
    status_novo: str,
    confirmado: bool,
) -> bool:
    tentativa_status_ativo = (
        status_anterior == "Expirado"
        and status_novo in AGENDA_STATUS_BLOQUEIAM_SLOT
    )
    if tentativa_status_ativo and status_novo != "Agendado":
        raise HTTPException(
            status_code=409,
            detail=(
                "Para reativar uma reserva expirada, use 'Reabilitar reserva' "
                "(segura o horario com um novo prazo de confirmacao) ou altere "
                "primeiro o status para Agendado."
            ),
        )
    reativando = tentativa_status_ativo and status_novo == "Agendado"
    if reativando and not confirmado:
        raise HTTPException(
            status_code=409,
            detail={
                "codigo": "CONFIRMACAO_REATIVACAO_RESERVA_EXPIRADA",
                "mensagem": (
                    "Esta reserva expirou. Se o cliente confirmou depois do prazo, "
                    "confirme a reativacao para o mesmo cliente. O horario sera agendado "
                    "somente se o slot ainda estiver livre."
                ),
                "confirmavel": True,
            },
        )
    return reativando
