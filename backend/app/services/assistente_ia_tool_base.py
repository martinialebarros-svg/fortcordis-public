"""Base comum das ferramentas do assistente de IA: o fuso local, os status de
agendamento ativos, o contexto que cada ferramenta recebe, a leitura e escrita
de JSON, a normalização de texto, a busca de registros por nome aproximado e a
leitura de datas e horas.

Antes ficavam em app/services/assistente_ia_tools.py, que continua
reexportando todos os nomes; o texto de cada definição e função é o mesmo.
"""

from __future__ import annotations

import json
import unicodedata
from dataclasses import dataclass
from datetime import date, datetime, time, timezone
from difflib import SequenceMatcher
from typing import Any, Optional
from zoneinfo import ZoneInfo

from fastapi import HTTPException, Request
from sqlalchemy.orm import Session

from app.models.assistente_ia import AssistenteIAConversa
from app.models.user import User


LOCAL_TZ = ZoneInfo("America/Fortaleza")
ACTIVE_APPOINTMENT_STATUSES = {
    "Agendado",
    "Reservado",
    "Confirmado",
    "Em atendimento",
    "Realizado",
    "Faltou",
}


@dataclass(slots=True)
class AssistenteIAToolContext:
    db: Session
    current_user: User
    conversa: AssistenteIAConversa
    request: Optional[Request] = None


def _json_dumps(value: Any) -> str:
    return json.dumps(value, ensure_ascii=False, default=str)


def _json_loads(value: Optional[str], fallback: Any) -> Any:
    if not value:
        return fallback
    try:
        return json.loads(value)
    except (TypeError, ValueError):
        return fallback


def _normalize_text(value: Any) -> str:
    raw = str(value or "").strip().lower()
    normalized = unicodedata.normalize("NFKD", raw)
    without_accents = "".join(char for char in normalized if not unicodedata.combining(char))
    alphanumeric = "".join(
        char if char.isalnum() else " "
        for char in without_accents
    )
    return " ".join(alphanumeric.split())


def _fuzzy_name_score(requested: str, candidate: str) -> float:
    direct = SequenceMatcher(None, requested, candidate).ratio()
    compact = SequenceMatcher(
        None,
        requested.replace(" ", ""),
        candidate.replace(" ", ""),
    ).ratio()
    requested_tokens = requested.split()
    candidate_tokens = candidate.split()
    token_score = 0.0
    if requested_tokens and candidate_tokens:
        token_score = sum(
            max(SequenceMatcher(None, token, candidate_token).ratio() for candidate_token in candidate_tokens)
            for token in requested_tokens
        ) / len(requested_tokens)
    return max(direct, compact, (direct * 0.55) + (token_score * 0.45))


def _confident_fuzzy_match(
    normalized_request: str,
    ranked: list[tuple[float, Any]],
) -> Any | None:
    if not ranked or len(normalized_request.replace(" ", "")) < 5:
        return None
    top_score, top_record = ranked[0]
    runner_up_score = ranked[1][0] if len(ranked) > 1 else 0.0
    request_length = len(normalized_request.replace(" ", ""))
    threshold = 0.86 if request_length <= 7 else 0.80 if request_length <= 14 else 0.77
    minimum_margin = 0.08 if top_score >= 0.92 else 0.12
    if top_score >= threshold and (top_score - runner_up_score) >= minimum_margin:
        return top_record
    return None


def _resolve_named_record(
    db: Session,
    model: Any,
    requested_name: str,
    *,
    entity_label: str,
    filters: Optional[list[Any]] = None,
    exigir_id: bool = False,
) -> tuple[Any | None, dict[str, Any] | None]:
    if exigir_id:
        raw_id = str(requested_name or "").strip().lstrip("#")
        if raw_id.isdigit():
            from app.services.tutor_identidade_service import exigir_tutor_utilizavel
            try:
                return exigir_tutor_utilizavel(db, int(raw_id)), None
            except HTTPException as exc:
                return None, {"ok": False, "error": str(exc.detail)}
        return None, {"ok": False, "error": "Selecione o tutor pelo ID (ex.: #184). O nome nao confirma a identidade; consulte os cadastros e revise os animais e contatos antes de selecionar."}
    normalized_request = _normalize_text(requested_name)
    if not normalized_request:
        return None, {
            "ok": False,
            "error": f"Informe o nome de {entity_label}.",
        }

    query = db.query(model)
    if hasattr(model, "ativo"):
        query = query.filter(model.ativo.in_([True, 1]))
    if filters:
        query = query.filter(*filters)
    records = query.order_by(model.nome.asc()).all()
    names = [(record, _normalize_text(getattr(record, "nome", ""))) for record in records]

    exact = [record for record, name in names if name == normalized_request]
    if len(exact) == 1:
        return exact[0], None

    contains = [
        record
        for record, name in names
        if normalized_request in name or name in normalized_request
    ]
    if len(contains) == 1:
        return contains[0], None

    request_tokens = set(normalized_request.split())
    token_matches = [
        record
        for record, name in names
        if request_tokens and request_tokens.issubset(set(name.split()))
    ]
    if len(token_matches) == 1:
        return token_matches[0], None

    ambiguous = exact or contains or token_matches
    if len(ambiguous) > 1:
        return None, {
            "ok": False,
            "error": f"Nome de {entity_label} ambiguo.",
            "matches": [
                {"id": int(record.id), "nome": str(record.nome)}
                for record in ambiguous[:8]
            ],
        }

    ranked = sorted(
        (
            (_fuzzy_name_score(normalized_request, name), record)
            for record, name in names
        ),
        key=lambda item: item[0],
        reverse=True,
    )
    if _normalize_text(entity_label) == "clinica":
        fuzzy_match = _confident_fuzzy_match(normalized_request, ranked)
        if fuzzy_match is not None:
            return fuzzy_match, None
    suggestions = [
        {"id": int(record.id), "nome": str(record.nome)}
        for score, record in ranked[:5]
        if score >= 0.35
    ]
    return None, {
        "ok": False,
        "error": f"{entity_label.capitalize()} nao encontrada.",
        "matches": suggestions,
    }


def _parse_iso_date(value: Optional[str], *, default: Optional[date] = None) -> date:
    raw = str(value or "").strip()
    if not raw and default is not None:
        return default
    try:
        return date.fromisoformat(raw)
    except ValueError as exc:
        raise ValueError("Data invalida. Use YYYY-MM-DD.") from exc


def _parse_hhmm(value: Optional[str]) -> Optional[time]:
    raw = str(value or "").strip()
    if not raw:
        return None
    for pattern in ("%H:%M", "%Hh%M", "%Hh"):
        try:
            return datetime.strptime(raw, pattern).time().replace(second=0, microsecond=0)
        except ValueError:
            continue
    raise ValueError("Horario invalido. Use HH:MM.")


def _as_local_datetime(value: Optional[datetime]) -> Optional[datetime]:
    if value is None:
        return None
    if value.tzinfo is None:
        return value.replace(tzinfo=LOCAL_TZ)
    return value.astimezone(LOCAL_TZ)


def _as_utc_datetime(value: Optional[datetime]) -> Optional[datetime]:
    if value is None:
        return None
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)
