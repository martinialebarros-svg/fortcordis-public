"""Conversão de instantes e datas locais, intervalos e arredondamento da grade."""

import re
from datetime import date, datetime, timedelta, tzinfo
from typing import Optional

from app.api.v1.endpoints import agenda as agenda_api
from app.models.agendamento import Agendamento

from .constantes import DIAS_SEMANA_PT, LOCAL_TZ


def _agora(tz: Optional[tzinfo] = None) -> datetime:
    return agenda_api.datetime.now(tz)


def _parse_hora_hhmm(value: Optional[str], fallback: str) -> str:
    raw = str(value or "").strip()
    if len(raw) != 5 or raw[2] != ":":
        return fallback

    hh = raw[:2]
    mm = raw[3:]
    if not (hh.isdigit() and mm.isdigit()):
        return fallback

    hora = int(hh)
    minuto = int(mm)
    if hora < 0 or hora > 23 or minuto < 0 or minuto > 59:
        return fallback
    return f"{hora:02d}:{minuto:02d}"


def _hora_para_minutos(value: str) -> int:
    hh, mm = value.split(":")
    return int(hh) * 60 + int(mm)


def _combine_date_hhmm(data_ref: date, hora_hhmm: str) -> datetime:
    hh, mm = hora_hhmm.split(":")
    return agenda_api.datetime(
        data_ref.year,
        data_ref.month,
        data_ref.day,
        int(hh),
        int(mm),
        0,
        0,
    )


def _minutos_entre(inicio: datetime, fim: datetime) -> int:
    return int((fim - inicio).total_seconds() // 60)


def _arredondar_para_proximo_slot(data_hora: datetime, intervalo_minutos: int) -> datetime:
    intervalo = max(1, int(intervalo_minutos))
    base = data_hora.replace(second=0, microsecond=0)
    total_min = (base.hour * 60) + base.minute
    resto = total_min % intervalo
    if resto == 0:
        return base
    total_ajustado = total_min + (intervalo - resto)
    inicio_dia = base.replace(hour=0, minute=0, second=0, microsecond=0)
    return inicio_dia + timedelta(minutes=total_ajustado)


def _formatar_data_com_semana_pt(data_iso: Optional[str]) -> str:
    raw = str(data_iso or "").strip()
    if not raw:
        return "data nao informada"
    try:
        data_ref = agenda_api.datetime.strptime(raw, "%Y-%m-%d").date()
    except ValueError:
        return raw
    return f"{raw} ({DIAS_SEMANA_PT[data_ref.weekday()]})"


def _hora_hhmm_para_minutos(value: Optional[str], fallback: int = 16 * 60) -> int:
    raw = str(value or "").strip()
    if len(raw) != 5 or raw[2] != ":":
        return fallback
    hh = raw[:2]
    mm = raw[3:]
    if not (hh.isdigit() and mm.isdigit()):
        return fallback
    hora = int(hh)
    minuto = int(mm)
    if hora < 0 or hora > 23 or minuto < 0 or minuto > 59:
        return fallback
    return (hora * 60) + minuto


def _parse_iso_datetime(value: Optional[str]) -> Optional[datetime]:
    if not value:
        return None

    raw = value.strip()
    if raw.endswith("Z"):
        raw = raw[:-1] + "+00:00"

    # Compatibilidade com bancos legados que armazenam offset como +00/-03 (sem minutos).
    if len(raw) > 10:
        sufixo = raw[10:]
        if not re.search(r"[+-]\d{2}:\d{2}$", sufixo):
            match_hhmm = re.search(r"([+-]\d{2})(\d{2})$", sufixo)
            if match_hhmm:
                sufixo = sufixo[: match_hhmm.start()] + f"{match_hhmm.group(1)}:{match_hhmm.group(2)}"
            else:
                match_hh = re.search(r"([+-]\d{2})$", sufixo)
                if match_hh:
                    sufixo = sufixo[: match_hh.start()] + f"{match_hh.group(1)}:00"
            raw = raw[:10] + sufixo

    try:
        return agenda_api.datetime.fromisoformat(raw)
    except ValueError:
        return None


def _to_local_naive(value: Optional[datetime]) -> Optional[datetime]:
    if value is None:
        return None
    if value.tzinfo is None:
        return value
    return value.astimezone(LOCAL_TZ).replace(tzinfo=None)


def _to_local_aware(value: Optional[datetime]) -> Optional[datetime]:
    if value is None:
        return None
    if value.tzinfo is None:
        # Interpreta datetimes sem timezone como horario local de Brasilia.
        return value.replace(tzinfo=LOCAL_TZ)
    return value.astimezone(LOCAL_TZ)


def _extract_date_filter(value: Optional[str]) -> Optional[str]:
    if not value:
        return None

    parsed = _parse_iso_datetime(value)
    if parsed is not None:
        return parsed.date().isoformat()

    # Fallback para valores no formato YYYY-MM-DD...
    candidate = value.strip().split("T", 1)[0].split(" ", 1)[0]
    if len(candidate) == 10:
        return candidate
    return None


def _coerce_datetime(value) -> Optional[datetime]:
    if isinstance(value, agenda_api.datetime):
        return _to_local_aware(value)
    if isinstance(value, str):
        parsed = _parse_iso_datetime(value.replace(" ", "T", 1))
        return _to_local_aware(parsed)
    return None


def _coerce_hora_hhmm(value: Optional[str]) -> Optional[str]:
    raw = str(value or "").strip()
    if not raw:
        return None
    match = re.match(r"^(\d{2}):(\d{2})", raw)
    if not match:
        return None
    hh = int(match.group(1))
    mm = int(match.group(2))
    if hh < 0 or hh > 23 or mm < 0 or mm > 59:
        return None
    return f"{hh:02d}:{mm:02d}"


def _coerce_data_iso(value: Optional[str]) -> Optional[str]:
    raw = str(value or "").strip()
    if not raw:
        return None
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", raw):
        return None
    return raw


def _intervalo_local_agendamento(
    item: Agendamento,
    *,
    fallback_duracao_min: int = 30,
) -> tuple[Optional[datetime], Optional[datetime]]:
    inicio_ref = _to_local_naive(_coerce_datetime(item.inicio))
    fim_ref = _to_local_naive(_coerce_datetime(item.fim))

    duracao_min = max(1, int(fallback_duracao_min or 30))
    if inicio_ref is not None and fim_ref is not None and fim_ref > inicio_ref:
        duracao_min = max(1, int((fim_ref - inicio_ref).total_seconds() // 60))

    data_iso = _coerce_data_iso(getattr(item, "data", None))
    hora_hhmm = _coerce_hora_hhmm(getattr(item, "hora", None))
    if data_iso and hora_hhmm:
        try:
            inicio_normalizado = agenda_api.datetime.strptime(f"{data_iso} {hora_hhmm}", "%Y-%m-%d %H:%M")
            fim_normalizado = inicio_normalizado + timedelta(minutes=duracao_min)
            return inicio_normalizado, fim_normalizado
        except ValueError:
            pass

    if inicio_ref is None:
        return None, None
    if fim_ref is None or fim_ref <= inicio_ref:
        fim_ref = inicio_ref + timedelta(minutes=duracao_min)
    return inicio_ref, fim_ref
