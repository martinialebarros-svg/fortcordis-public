"""Conversão de datas clínicas, fuso operacional e formatação."""

from datetime import datetime, timedelta, timezone
from typing import Any, Optional

ATENDIMENTO_LOCAL_TZ = timezone(timedelta(hours=-3), name="America/Fortaleza")


def _parse_datetime(value: Optional[str]) -> Optional[datetime]:
    if value is None:
        return None
    if isinstance(value, datetime):
        return value
    raw = str(value).strip()
    if not raw:
        return None
    if raw.endswith("Z"):
        raw = raw[:-1] + "+00:00"
    try:
        return datetime.fromisoformat(raw)
    except ValueError:
        return None


def _to_local_naive(value: Optional[datetime]) -> Optional[datetime]:
    if value is None or value.tzinfo is None:
        return value
    return value.astimezone(ATENDIMENTO_LOCAL_TZ).replace(tzinfo=None)


def _to_iso(value: Any) -> Optional[str]:
    if value is None:
        return None
    if isinstance(value, datetime):
        return value.isoformat()
    if hasattr(value, "isoformat"):
        try:
            return value.isoformat()
        except Exception:
            return str(value)
    return str(value)


def _to_operational_iso(value: Any) -> Optional[str]:
    if value is None:
        return None
    if not isinstance(value, datetime):
        return _to_iso(value)
    if value.tzinfo is None:
        local_value = value.replace(tzinfo=ATENDIMENTO_LOCAL_TZ)
    else:
        local_value = value.astimezone(ATENDIMENTO_LOCAL_TZ)
    return local_value.isoformat()


def _formatar_data_hora(value: Any) -> str:
    if not value:
        return "-"
    if isinstance(value, datetime):
        return value.strftime("%d/%m/%Y %H:%M")
    try:
        parsed = _parse_datetime(str(value))
        if parsed:
            return parsed.strftime("%d/%m/%Y %H:%M")
    except Exception:
        pass
    return str(value)


def _formatar_data_curta(value: Any) -> str:
    if not value:
        return ""
    if isinstance(value, datetime):
        return value.strftime("%d/%m/%Y")
    try:
        parsed = _parse_datetime(str(value))
        if parsed:
            return parsed.strftime("%d/%m/%Y")
    except Exception:
        pass
    return str(value)
