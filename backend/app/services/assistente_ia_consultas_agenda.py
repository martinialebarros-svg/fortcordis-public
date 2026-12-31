"""Ferramentas de consulta do assistente de IA, só de leitura: localizar
agendamentos, verificar disponibilidade, consultar o perfil Clínicas 360 e
comparar clínicas, ver o funcionamento da agenda num dia e listar os
bloqueios da agenda. Também ficam aqui os dois auxiliares de funcionamento
que a exceção de agenda reaproveita.

consultar_deslocamento_clinicas continua em assistente_ia_tools.py, porque os
testes substituem lá obter_ou_criar_deslocamento e serialize_deslocamento.

Antes ficavam em app/services/assistente_ia_tools.py, que continua
reexportando todos os nomes; o texto de cada função é o mesmo.
"""

from __future__ import annotations

from datetime import date, datetime, time, timedelta
from typing import Any, Optional

from fastapi import HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.api.v1.endpoints import agenda
from app.api.v1.endpoints.agenda import modelos
from app.core.agenda_config import (
    DEFAULT_AGENDA_SEMANAL,
    DEFAULT_EXCECAO_FIM,
    DEFAULT_EXCECAO_INICIO,
    carregar_agenda_excecoes,
    carregar_agenda_feriados,
    carregar_agenda_semanal,
    obter_excecao_data,
    obter_feriado,
)
from app.models.agendamento import Agendamento
from app.models.agenda_bloqueio import AgendaBloqueio
from app.models.clinica import Clinica
from app.models.configuracao import Configuracao
from app.models.paciente import Paciente
from app.models.servico import Servico
from app.schemas.agenda_preferencia import AgendaPreferencia
from app.services.assistente_ia_clinics360 import clinic_360_profile, compare_clinics_360
from app.services.google_maps_cost_control import GoogleMapsCostBlocked
from app.services.assistente_ia_tool_base import (
    LOCAL_TZ,
    ACTIVE_APPOINTMENT_STATUSES,
    AssistenteIAToolContext,
    _resolve_named_record,
    _parse_iso_date,
    _parse_hhmm,
    _as_local_datetime,
)


def localizar_agendamentos(
    ctx: AssistenteIAToolContext,
    *,
    data: str,
    horario: Optional[str],
    clinica: Optional[str],
    servico: Optional[str],
) -> dict[str, Any]:
    try:
        data_ref = _parse_iso_date(data)
        horario_ref = _parse_hhmm(horario)
    except ValueError as exc:
        return {"ok": False, "error": str(exc)}

    clinica_obj: Optional[Clinica] = None
    servico_obj: Optional[Servico] = None
    if str(clinica or "").strip():
        clinica_obj, error = _resolve_named_record(
            ctx.db,
            Clinica,
            str(clinica),
            entity_label="clinica",
        )
        if error:
            return error
    if str(servico or "").strip():
        servico_obj, error = _resolve_named_record(
            ctx.db,
            Servico,
            str(servico),
            entity_label="servico",
        )
        if error:
            return error

    query = ctx.db.query(Agendamento).filter(
        func.date(Agendamento.inicio) == data_ref.isoformat(),
        Agendamento.status.in_(sorted(ACTIVE_APPOINTMENT_STATUSES)),
    )
    if clinica_obj is not None:
        query = query.filter(Agendamento.clinica_id == clinica_obj.id)
    if servico_obj is not None:
        query = query.filter(Agendamento.servico_id == servico_obj.id)
    appointments = query.order_by(Agendamento.inicio.asc(), Agendamento.id.asc()).limit(100).all()

    if horario_ref is not None:
        appointments = [
            item
            for item in appointments
            if (_as_local_datetime(item.inicio) or datetime.min.replace(tzinfo=LOCAL_TZ)).time().replace(
                second=0,
                microsecond=0,
            )
            == horario_ref
        ]

    clinic_ids = {int(item.clinica_id) for item in appointments if item.clinica_id}
    service_ids = {int(item.servico_id) for item in appointments if item.servico_id}
    patient_ids = {int(item.paciente_id) for item in appointments if item.paciente_id}
    clinic_map = {
        int(item.id): str(item.nome)
        for item in ctx.db.query(Clinica).filter(Clinica.id.in_(clinic_ids)).all()
    } if clinic_ids else {}
    service_map = {
        int(item.id): str(item.nome)
        for item in ctx.db.query(Servico).filter(Servico.id.in_(service_ids)).all()
    } if service_ids else {}
    patient_map = {
        int(item.id): str(item.nome or "").strip().split()[0]
        for item in ctx.db.query(Paciente).filter(Paciente.id.in_(patient_ids)).all()
    } if patient_ids else {}

    matches = []
    for item in appointments[:20]:
        inicio = _as_local_datetime(item.inicio)
        fim = _as_local_datetime(item.fim)
        matches.append(
            {
                "agendamento_id": int(item.id),
                "inicio": inicio.isoformat() if inicio else None,
                "fim": fim.isoformat() if fim else None,
                "horario": inicio.strftime("%H:%M") if inicio else str(item.hora or ""),
                "status": str(item.status or ""),
                "clinica": {
                    "id": int(item.clinica_id) if item.clinica_id else None,
                    "nome": clinic_map.get(int(item.clinica_id)) if item.clinica_id else str(item.clinica or ""),
                },
                "servico": {
                    "id": int(item.servico_id) if item.servico_id else None,
                    "nome": service_map.get(int(item.servico_id)) if item.servico_id else str(item.servico or ""),
                },
                "paciente_primeiro_nome": (
                    patient_map.get(int(item.paciente_id))
                    if item.paciente_id
                    else str(item.paciente or "").strip().split()[0] if str(item.paciente or "").strip() else None
                ),
            }
        )

    return {
        "ok": True,
        "data": data_ref.isoformat(),
        "horario": horario_ref.strftime("%H:%M") if horario_ref else None,
        "total": len(appointments),
        "matches": matches,
        "truncado": len(appointments) > len(matches),
        "orientacao": (
            "Ha mais de um candidato. Solicite desambiguacao antes de preparar qualquer exclusao."
            if len(appointments) > 1
            else "Use o agendamento_id retornado para preparar uma acao, se solicitado."
        ),
    }


def verificar_disponibilidade(
    ctx: AssistenteIAToolContext,
    *,
    clinica: str,
    servico: str,
    data_inicio: Optional[str],
    dias: int,
    preferencia: Optional[dict[str, Any]] = None,
) -> dict[str, Any]:
    clinica_obj, error = _resolve_named_record(
        ctx.db,
        Clinica,
        clinica,
        entity_label="clinica",
    )
    if error:
        return error
    servico_obj, error = _resolve_named_record(
        ctx.db,
        Servico,
        servico,
        entity_label="servico",
    )
    if error:
        return error

    try:
        criterio = AgendaPreferencia.model_validate(preferencia) if preferencia is not None else None
        inicio = _parse_iso_date(
            (criterio.data_inicio if criterio else None) or data_inicio,
            default=datetime.now(LOCAL_TZ).date(),
        )
    except ValueError as exc:
        return {"ok": False, "error": str(exc)}
    hoje = datetime.now(LOCAL_TZ).date()
    if inicio < hoje:
        inicio = hoje
    dias = max(1, min(14, int(dias or 7)))
    if criterio and criterio.data_fim:
        fim = date.fromisoformat(criterio.data_fim)
        if fim < hoje:
            return {"ok": False, "error": "O periodo da preferencia ja terminou. Informe um novo intervalo."}
        dias = (fim - inicio).days + 1
    else:
        fim = inicio + timedelta(days=dias - 1)

    slots: list[dict[str, Any]] = []
    dias_consultados: list[dict[str, Any]] = []
    for offset in range(dias):
        data_ref = inicio + timedelta(days=offset)
        if criterio and not criterio.permite_data(data_ref):
            continue
        payload = modelos.SugestaoHorarioPayload(
            data=data_ref.isoformat(),
            origem_atendimento="clinica_parceira",
            clinica_id=int(clinica_obj.id),
            servico_id=int(servico_obj.id),
            duracao_minutos=int(servico_obj.duracao_minutos or 30),
            intervalo_minutos=15,
            limite=6,
            perfil_deslocamento="comercial",
            preferencia=criterio,
        )
        try:
            result = agenda.sugerir_horarios_agenda(
                payload=payload,
                db=ctx.db,
                current_user=ctx.current_user,
            )
        except GoogleMapsCostBlocked:
            # A budget failure is not evidence that a day has no availability.
            # Stop this action before querying another day or asking the model
            # to infer a scheduling result from an incomplete search.
            ctx.db.rollback()
            raise
        except HTTPException as exc:
            dias_consultados.append(
                {
                    "data": data_ref.isoformat(),
                    "total": 0,
                    "motivo": str(exc.detail),
                }
            )
            continue

        day_items = result.get("items") if isinstance(result, dict) else []
        day_items = day_items if isinstance(day_items, list) else []
        if criterio:
            inicio_min, fim_min = criterio.limites_horarios()
            inicio_local = datetime.combine(data_ref, time.min, tzinfo=LOCAL_TZ)
            limite_inicio = inicio_local + timedelta(minutes=inicio_min)
            limite_fim = inicio_local + timedelta(minutes=fim_min)
            filtrados = []
            for item in day_items:
                try:
                    item_inicio = _as_local_datetime(datetime.fromisoformat(str(item['inicio']).replace('Z', '+00:00')))
                    item_fim = _as_local_datetime(datetime.fromisoformat(str(item['fim']).replace('Z', '+00:00')))
                    if limite_inicio <= item_inicio < item_fim <= limite_fim:
                        filtrados.append(item)
                except (ValueError, TypeError, KeyError):
                    continue
            day_items = filtrados
        dias_consultados.append(
            {
                "data": data_ref.isoformat(),
                "total": len(day_items),
                "motivo": str(result.get("motivo") or "") if isinstance(result, dict) else "",
            }
        )
        for item in day_items[:4]:
            if not isinstance(item, dict):
                continue
            slots.append(
                {
                    "inicio": item.get("inicio"),
                    "fim": item.get("fim"),
                    "risco": item.get("risco"),
                    "score_operacional": item.get("score"),
                    "deslocamento_total_min": item.get("tempo_deslocamento_total_min"),
                    "destino": item.get("destino_operacional"),
                }
            )
            if len(slots) >= 12:
                break
        if len(slots) >= 12:
            break

    return {
        "ok": True,
        "clinica": {"id": int(clinica_obj.id), "nome": str(clinica_obj.nome)},
        "servico": {
            "id": int(servico_obj.id),
            "nome": str(servico_obj.nome),
            "duracao_minutos": int(servico_obj.duracao_minutos or 30),
        },
        "periodo": {
            "inicio": inicio.isoformat(),
            "fim": fim.isoformat(),
            "dias_solicitados": dias,
        },
        "preferencia": criterio.model_dump(exclude_none=True) if criterio else None,
        "slots": slots,
        "dias_consultados": dias_consultados,
        "dados_pessoais_incluidos": False,
        "orientacao": (
            "Nenhuma opcao encontrada dentro da preferencia solicitada. Consulte o administrador antes de ampliar o periodo ou turno."
            if criterio and not slots else
            "Os slots sao candidatos operacionais e devem ser confirmados novamente antes de criar um agendamento."
        ),
    }


def consultar_clinica_360(
    ctx: AssistenteIAToolContext,
    *,
    clinica: str,
    periodo_dias: int,
) -> dict[str, Any]:
    clinic, error = _resolve_named_record(
        ctx.db,
        Clinica,
        clinica,
        entity_label="clinica",
    )
    if error:
        return error
    return clinic_360_profile(
        ctx.db,
        int(clinic.id),
        period_days=max(30, min(365, int(periodo_dias or 90))),
    )


def comparar_clinicas_360(
    ctx: AssistenteIAToolContext,
    *,
    clinicas: list[str],
    periodo_dias: int,
) -> dict[str, Any]:
    resolved_ids: list[int] = []
    for requested_name in clinicas:
        clinic, error = _resolve_named_record(
            ctx.db,
            Clinica,
            requested_name,
            entity_label="clinica",
        )
        if error:
            return {**error, "clinica_solicitada": requested_name}
        if int(clinic.id) not in resolved_ids:
            resolved_ids.append(int(clinic.id))
    if len(resolved_ids) < 2:
        return {"ok": False, "error": "Informe ao menos duas clinicas diferentes."}
    return compare_clinics_360(
        ctx.db,
        resolved_ids,
        period_days=max(30, min(365, int(periodo_dias or 90))),
    )


def _agenda_configuration_rules(db: Session) -> tuple[list[dict[str, Any]], dict[str, Any], list[dict[str, Any]]]:
    config = db.query(Configuracao).order_by(Configuracao.id.asc()).first()
    exceptions = carregar_agenda_excecoes(getattr(config, "agenda_excecoes", None) if config else None)
    weekly = carregar_agenda_semanal(getattr(config, "agenda_semanal", None) if config else None)
    holidays = carregar_agenda_feriados(getattr(config, "agenda_feriados", None) if config else None)
    return exceptions, weekly, holidays


def _agenda_day_window(
    reference_date: date,
    *,
    exceptions: list[dict[str, Any]],
    weekly: dict[str, Any],
    holidays: list[dict[str, Any]],
) -> dict[str, Any]:
    exception = obter_excecao_data(reference_date, exceptions)
    if exception is not None:
        return {
            "data": reference_date.isoformat(),
            "ativo": bool(exception.get("ativo", False)),
            "inicio": str(exception.get("inicio") or DEFAULT_EXCECAO_INICIO),
            "fim": str(exception.get("fim") or DEFAULT_EXCECAO_FIM),
            "motivo": str(exception.get("motivo") or "").strip() or None,
            "fonte": "excecao",
        }

    day_key = str(reference_date.isoweekday())
    day_config = weekly.get(day_key) or DEFAULT_AGENDA_SEMANAL[day_key]
    holiday = obter_feriado(reference_date, holidays)
    return {
        "data": reference_date.isoformat(),
        "ativo": bool(day_config.get("ativo", False)) and holiday is None,
        "inicio": str(day_config.get("inicio") or DEFAULT_AGENDA_SEMANAL[day_key]["inicio"]),
        "fim": str(day_config.get("fim") or DEFAULT_AGENDA_SEMANAL[day_key]["fim"]),
        "motivo": (
            str(holiday.get("descricao") or "").strip() or "Feriado"
            if holiday is not None
            else None
        ),
        "fonte": "feriado" if holiday is not None else "agenda_semanal",
    }


def consultar_funcionamento_agenda(
    ctx: AssistenteIAToolContext,
    *,
    data: str,
) -> dict[str, Any]:
    try:
        reference_date = _parse_iso_date(data)
    except ValueError as exc:
        return {"ok": False, "error": str(exc)}
    exceptions, weekly, holidays = _agenda_configuration_rules(ctx.db)
    window = _agenda_day_window(
        reference_date,
        exceptions=exceptions,
        weekly=weekly,
        holidays=holidays,
    )
    return {
        "ok": True,
        "funcionamento": window,
        "escopo": "agenda geral da FortCordis",
        "orientacao": (
            "A agenda esta aberta no periodo informado."
            if window["ativo"]
            else "A agenda esta fechada na data informada."
        ),
    }


def listar_bloqueios_agenda(
    ctx: AssistenteIAToolContext,
    *,
    data_inicio: str,
    dias: int,
) -> dict[str, Any]:
    try:
        start_date = _parse_iso_date(data_inicio)
    except ValueError as exc:
        return {"ok": False, "error": str(exc)}
    end_date = start_date + timedelta(days=max(1, min(31, int(dias or 7))))
    items = []
    for row in ctx.db.query(AgendaBloqueio).filter(AgendaBloqueio.ativo.is_(True)).all():
        start = _as_local_datetime(row.inicio)
        end = _as_local_datetime(row.fim)
        if start is None or end is None or start.date() >= end_date or end.date() < start_date:
            continue
        items.append({
            "bloqueio_id": row.id,
            "inicio": start.isoformat(),
            "fim": end.isoformat(),
            "motivo": row.motivo,
        })
    items.sort(key=lambda item: item["inicio"])
    return {"ok": True, "periodo": {"inicio": start_date.isoformat(), "fim": end_date.isoformat()}, "items": items}
