"""Supplemental evidence is resolved per patient and acquisition, never persisted as a range."""
from collections.abc import Mapping
from typing import Any

from app.utils.echo_canine_supplemental_reference import canine_supplemental_references
from app.utils.echo_feline_supplemental_reference import feline_supplemental_references
from app.utils.referencia_eco_defaults import normalizar_especie_referencia


def supplemental_references(measurements: Mapping[str, Any], species: Any, *,
                            age: Any = None, weight_kg: Any = None, breed: Any = None) -> dict[str, dict[str, Any]]:
    normalized = normalizar_especie_referencia(species)
    if normalized == "Felina":
        return feline_supplemental_references(measurements, normalized, age=age, weight_kg=weight_kg)
    if normalized == "Canina":
        return canine_supplemental_references(measurements, normalized, age=age, weight_kg=weight_kg, breed=breed)
    return {}
