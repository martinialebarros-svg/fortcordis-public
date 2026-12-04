"""Permissões, bloqueios ativos, compatibilidade de schema, duração de serviço, lock e commit de escrita."""

from datetime import timedelta
from typing import Any, Optional

from fastapi import HTTPException
from sqlalchemy import inspect, text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.api.v1.endpoints import agenda as agenda_api
from app.models.agenda_bloqueio import AgendaBloqueio
from app.models.agendamento import Agendamento
from app.models.configuracao import Configuracao
from app.models.servico import Servico

from . import horarios
from .constantes import AGENDA_WRITE_LOCK_KEY


def _usuario_tem_papel(usuario: Any, papel: str) -> bool:
    metodo = getattr(usuario, "tem_papel", None)
    if callable(metodo):
        try:
            return bool(metodo(papel))
        except Exception:
            return False
    return False


def _listar_bloqueios_ativos(db: Session) -> list[AgendaBloqueio]:
    cache_key = "_agenda_bloqueios_table_available"
    available = db.info.get(cache_key)
    if available is None:
        # A sessao ja retém uma conexao; inspecionar o Engine pediria outra
        # ao pool e poderia bloquear a propria requisicao sob concorrencia.
        available = "agenda_bloqueios" in agenda_api.inspect(db.connection()).get_table_names()
        db.info[cache_key] = available
    if not available:
        return []
    return db.query(AgendaBloqueio).filter(AgendaBloqueio.ativo.is_(True)).all()


def _ensure_agendamento_workflow_columns(db: Session) -> None:
    """Compatibilidade legada executada no startup, nunca no caminho HTTP."""
    if db.info.get("_agenda_workflow_columns_checked"):
        return

    bind = db.get_bind()
    insp = agenda_api.inspect(bind)
    if "agendamentos" not in insp.get_table_names():
        db.info["_agenda_workflow_columns_checked"] = True
        return

    colunas = {col["name"] for col in insp.get_columns("agendamentos")}
    alteracoes: dict[str, str] = {
        "excecao_sobreposicao": 'ALTER TABLE "agendamentos" ADD COLUMN excecao_sobreposicao TEXT',
        "tutor_id": 'ALTER TABLE "agendamentos" ADD COLUMN tutor_id INTEGER',
        "origem_atendimento": 'ALTER TABLE "agendamentos" ADD COLUMN origem_atendimento VARCHAR(32) DEFAULT \'clinica_parceira\'',
        "reserva_expira_em": 'ALTER TABLE "agendamentos" ADD COLUMN reserva_expira_em TIMESTAMP',
        "excecao_deslocamento_concedida_em": 'ALTER TABLE "agendamentos" ADD COLUMN excecao_deslocamento_concedida_em TIMESTAMP',
        "excecao_deslocamento_concedida_por_id": 'ALTER TABLE "agendamentos" ADD COLUMN excecao_deslocamento_concedida_por_id INTEGER',
        "excecao_deslocamento_concedida_por_nome": 'ALTER TABLE "agendamentos" ADD COLUMN excecao_deslocamento_concedida_por_nome VARCHAR(255)',
        "excecao_deslocamento_motivo": 'ALTER TABLE "agendamentos" ADD COLUMN excecao_deslocamento_motivo TEXT',
        "excecao_deslocamento_escopo": 'ALTER TABLE "agendamentos" ADD COLUMN excecao_deslocamento_escopo VARCHAR(64)',
        "excecao_agenda_fechada_escopo": 'ALTER TABLE "agendamentos" ADD COLUMN excecao_agenda_fechada_escopo VARCHAR(100)',
    }

    faltantes = [sql for coluna, sql in alteracoes.items() if coluna not in colunas]
    if not faltantes:
        db.info["_agenda_workflow_columns_checked"] = True
        return

    for sql in faltantes:
        db.execute(text(sql))
    db.execute(
        text(
            "UPDATE agendamentos SET origem_atendimento = 'clinica_parceira' "
            "WHERE origem_atendimento IS NULL OR TRIM(origem_atendimento) = ''"
        )
    )
    db.commit()
    db.info["_agenda_workflow_columns_checked"] = True


def _fill_data_hora_from_inicio(agendamento: Agendamento) -> None:
    inicio_dt = horarios._coerce_datetime(agendamento.inicio)
    if inicio_dt is None:
        return
    agendamento.data = inicio_dt.strftime("%Y-%m-%d")
    agendamento.hora = inicio_dt.strftime("%H:%M")


def _apply_service_duration_if_needed(
    db: Session,
    agendamento: Agendamento,
    *,
    force_from_service: bool = False,
) -> None:
    inicio_dt = horarios._coerce_datetime(agendamento.inicio)
    if inicio_dt is None:
        return

    fim_dt = horarios._coerce_datetime(agendamento.fim)

    if agendamento.servico_id:
        servico = db.query(Servico).filter(Servico.id == agendamento.servico_id).first()
        if servico and servico.duracao_minutos and servico.duracao_minutos > 0:
            agendamento.fim = inicio_dt + timedelta(minutes=int(servico.duracao_minutos))
            return
        if force_from_service:
            agendamento.fim = inicio_dt + timedelta(minutes=30)
            return

    if fim_dt is not None and fim_dt > inicio_dt:
        return

    agendamento.fim = inicio_dt + timedelta(minutes=30)


def _resolver_duracao_servico(
    db: Session,
    *,
    servico_id: Optional[int],
    fallback_minutos: int = 30,
) -> int:
    fallback = max(5, int(fallback_minutos or 30))
    if not servico_id:
        return fallback

    servico = db.query(Servico).filter(Servico.id == servico_id).first()
    if not servico:
        raise HTTPException(status_code=404, detail="Servico nao encontrado.")

    duracao = int(servico.duracao_minutos or 0)
    if duracao <= 0:
        return fallback
    return max(5, duracao)


def _is_slot_overlap_db_error(exc: Exception) -> bool:
    original = getattr(exc, "orig", None)
    sqlstate = str(
        getattr(original, "sqlstate", None)
        or getattr(original, "pgcode", None)
        or ""
    ).strip()
    if sqlstate == "23P01":
        return True
    return "ex_agendamentos_slot_ativo" in str(exc).lower()


def _commit_agenda_write(db: Session) -> None:
    try:
        db.commit()
    except SQLAlchemyError as exc:
        db.rollback()
        if _is_slot_overlap_db_error(exc):
            raise HTTPException(
                status_code=409,
                detail="Horario indisponivel: ja existe atendimento sobreposto neste slot.",
            ) from exc
        raise HTTPException(
            status_code=500,
            detail="Erro ao salvar agendamento no banco de dados.",
        ) from exc


def _adquirir_lock_escrita_agenda(db: Session) -> None:
    if db.info.get("_agenda_write_lock"):
        return

    bind = db.get_bind()
    dialect_name = str(getattr(getattr(bind, "dialect", None), "name", "")).lower()

    if dialect_name == "sqlite":
        # Em SQLite, BEGIN IMMEDIATE antecipa o lock de escrita e evita corrida
        # entre duas transacoes que validam slot ao mesmo tempo.
        if not db.in_transaction():
            db.execute(text("BEGIN IMMEDIATE"))
    elif dialect_name in {"postgres", "postgresql"}:
        db.execute(text("SELECT pg_advisory_xact_lock(:lock_key)"), {"lock_key": AGENDA_WRITE_LOCK_KEY})
    else:
        (
            db.query(Configuracao)
            .order_by(Configuracao.id.asc())
            .with_for_update()
            .first()
        )

    db.info["_agenda_write_lock"] = True
