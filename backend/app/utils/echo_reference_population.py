"""Study-specific population eligibility; never infer precise age from a range."""
from __future__ import annotations

import math
import re
import unicodedata
from typing import Any


def parse_echo_age_months(age: Any) -> float | None:
    text = "".join(char for char in unicodedata.normalize("NFKD", str(age or "").strip())
                   if not unicodedata.combining(char)).lower()
    text = re.sub(r"\s*\(estimada\)$", "", text)
    tokens = list(re.finditer(r"(\d+(?:[.,]\d+)?)\s*(anos?|years?|a|y|mes(?:es)?|months?|m|dias?|days?|d|semanas?|weeks?|w)\b", text, re.ASCII))
    if not tokens:
        return None
    def category(unit: str) -> str:
        return "years" if unit.startswith(("a", "y")) else "months" if unit.startswith("m") else "weeks" if unit.startswith(("s", "w")) else "days"
    units = [category(token[2]) for token in tokens]
    if len(set(units)) != len(units):
        return None
    remaining = text
    for token in reversed(tokens):
        remaining = remaining[:token.start()] + " " + remaining[token.end():]
    if re.sub(r"[\s,;+]|\be\b|\band\b", "", remaining):
        return None
    factors = {"years": 12, "months": 1, "weeks": 7 / 30.4375, "days": 1 / 30.4375}
    months = sum(float(token[1].replace(",", ".")) * factors[unit] for token, unit in zip(tokens, units))
    return months if math.isfinite(months) and months >= 0 else None


def reference_population_issue(*, age: Any = None, weight_kg: Any = None,
                               min_age_months: float | None = None, max_age_months: float | None = None,
                               min_age_exclusive: bool = False,
                               min_weight_kg: float | None = None, max_weight_kg: float | None = None,
                               require_positive_weight: bool = False) -> str | None:
    if min_age_months is not None or max_age_months is not None:
        months = parse_echo_age_months(age)
        if months is None:
            return "Informe idade precisa para confirmar a população do estudo; idade ausente ou ambígua não confirma elegibilidade."
        if ((min_age_months is not None and (months < min_age_months or (min_age_exclusive and months == min_age_months)))
                or (max_age_months is not None and months > max_age_months)):
            return "Idade fora da população adotada para este estudo; referência não aplicada."
    if require_positive_weight or min_weight_kg is not None or max_weight_kg is not None:
        raw = str(weight_kg).strip() if isinstance(weight_kg, (int, float, str)) and not isinstance(weight_kg, bool) else ""
        try:
            weight = float(raw.replace(",", ".")) if re.fullmatch(r"[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)(?:e[+-]?\d+)?", raw, re.IGNORECASE | re.ASCII) else float("nan")
        except (TypeError, ValueError):
            weight = float("nan")
        if isinstance(weight_kg, bool) or not math.isfinite(weight) or weight <= 0:
            return "Informe peso positivo e finito para confirmar a população do estudo."
        if ((min_weight_kg is not None and weight < min_weight_kg)
                or (max_weight_kg is not None and weight > max_weight_kg)):
            return "Peso fora da população adotada para este estudo; referência não aplicada."
    return None
