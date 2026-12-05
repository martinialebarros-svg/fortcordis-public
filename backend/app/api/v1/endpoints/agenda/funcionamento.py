"""Regras de funcionamento e exceções para horários de agenda fechada."""

from datetime import timedelta
from typing import Optional

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.core.agenda_config import (
    carregar_agenda_excecoes,
    carregar_agenda_feriados,
    carregar_agenda_semanal,
    validar_horario_agenda,
)
from app.models.agendamento import Agendamento
from app.models.configuracao import Configuracao

from . import horarios


def _obter_regras_agenda(db: Session) -> tuple[dict, list, list]:
    # A Agenda não usa os binários de documentos contidos na mesma linha.
    # Projeção escalar também evita reutilizar uma entidade ORM desatualizada.
    config = db.query(
        Configuracao.agenda_semanal,
        Configuracao.agenda_feriados,
        Configuracao.agenda_excecoes,
    ).first()
    if not config:
        return carregar_agenda_semanal(None), carregar_agenda_feriados(None), carregar_agenda_excecoes(None)

    return (
        carregar_agenda_semanal(getattr(config, "agenda_semanal", None)),
        carregar_agenda_feriados(getattr(config, "agenda_feriados", None)),
        carregar_agenda_excecoes(getattr(config, "agenda_excecoes", None)),
    )


def _motivo_agenda_fechada_confirmavel(mensagem: str) -> bool:
    texto = str(mensagem or "").strip()
    return texto.startswith(
        (
            "Agenda fechada",
            "Horario fora do funcionamento da agenda",
            "Horario fora da excecao desta data",
        )
    )


def _escopo_excecao_agenda_fechada(agendamento: Agendamento) -> str:
    inicio = horarios._to_local_naive(horarios._coerce_datetime(agendamento.inicio))
    fim = horarios._to_local_naive(horarios._coerce_datetime(agendamento.fim))
    return f"{inicio.isoformat() if inicio else ''}|{fim.isoformat() if fim else ''}"


def _excecao_agenda_fechada_ativa(agendamento: Agendamento) -> bool:
    escopo = getattr(agendamento, "excecao_agenda_fechada_escopo", None)
    return bool(escopo and escopo == _escopo_excecao_agenda_fechada(agendamento))


def _validar_agendamento_no_funcionamento(
    db: Session,
    agendamento: Agendamento,
    *,
    permitir_excecao_agenda_fechada: bool = False,
) -> Optional[str]:
    inicio_dt = horarios._coerce_datetime(agendamento.inicio)
    if inicio_dt is None:
        raise HTTPException(status_code=422, detail="Horario de inicio invalido.")

    fim_dt = horarios._coerce_datetime(agendamento.fim)
    if fim_dt is None:
        fim_dt = inicio_dt + timedelta(minutes=30)

    inicio_local = horarios._to_local_naive(inicio_dt)
    fim_local = horarios._to_local_naive(fim_dt)
    if inicio_local is None or fim_local is None:
        raise HTTPException(status_code=422, detail="Nao foi possivel validar o horario informado.")

    agenda_semanal, agenda_feriados, agenda_excecoes = _obter_regras_agenda(db)
    valido, mensagem = validar_horario_agenda(
        inicio_local=inicio_local,
        fim_local=fim_local,
        agenda_semanal=agenda_semanal,
        agenda_feriados=agenda_feriados,
        agenda_excecoes=agenda_excecoes,
    )
    if not valido:
        if permitir_excecao_agenda_fechada and _motivo_agenda_fechada_confirmavel(mensagem):
            return mensagem
        raise HTTPException(status_code=422, detail=mensagem)
    return None
