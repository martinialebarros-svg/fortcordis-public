"""Feline control-cohort descriptions; no inferred individual reference limits."""
from __future__ import annotations

import math
import re
from collections.abc import Mapping
from typing import Any

from app.utils.echo_reference_population import reference_population_issue
from app.utils.echo_feline_pediatric_reference import is_feline_pediatric_context
from app.utils.referencia_eco_defaults import normalizar_especie_referencia

FELINE_SUPPLEMENTAL_KEYS = ("TAPSE", "MAPSE", "Fracao_encurtamento_AE", "AE_diametro_max")
SPALLA = {
    "source": "Spalla et al. (2017)", "doi": "10.1111/jvim.14697",
    "bibliography": "Spalla et al. (2017). Mitral Annular Plane Systolic Excursion and Tricuspid Annular Plane Systolic Excursion in Cats with Hypertrophic Cardiomyopathy. DOI: 10.1111/jvim.14697.",
}
MACHADO = {
    "source": "Machado et al. (2024)", "doi": "10.1016/j.jvc.2024.08.002",
    "bibliography": "Machado et al. (2024). Left atrial fractional shortening in cats: a comparison between two echocardiographic views. DOI: 10.1016/j.jvc.2024.08.002.",
}
DESCRIPTIVE_NOTE = "Média ± DP dos controles; não é intervalo individual de normalidade e não permite classificação automática. Sedação não especificada na publicação. Interpretar com os demais achados."
SPALLA_POPULATION = "27 gatos controles saudáveis; idade mediana 4,8 anos (IIQ 2–7,9); aplicação ao peso de 3,7–5,2 kg recomendada pelos autores. Modo M anatômico em apical esquerdo de 4 câmaras, borda anterior e média de 5 ciclos consecutivos"
MACHADO_POPULATION = "40 gatos controles; idade mediana 5,8 anos (IIQ 2,8–11), peso mediano 4,3 kg (IIQ 3,8–5,0). Extremos de idade e peso não publicados; IIQ não define elegibilidade. Borda interna a borda interna, média de 3 ciclos; métodos não intercambiáveis"


def _has_measurement(value: Any) -> bool:
    if isinstance(value, bool) or not isinstance(value, (int, float, str)):
        return False
    text = str(value).strip()
    if not re.fullmatch(r"(?:\d+(?:[.,]\d+)?|[.,]\d+)", text, flags=re.ASCII):
        return False
    number = float(text.replace(",", "."))
    return math.isfinite(number) and number >= 0


def feline_supplemental_references(
    measurements: Mapping[str, Any], species: Any, *, age: Any = None, weight_kg: Any = None,
) -> dict[str, dict[str, Any]]:
    """Adult >=12 months is conservative policy, not a published age boundary.

    Spalla's explicit recommended weight domain is honored. Machado's IQR
    never becomes a weight/age domain. The narrow confidence limits in both
    publications must not be used as individual reference intervals.
    """
    if normalizar_especie_referencia(species) != "Felina":
        return {}
    result = {}
    for key in FELINE_SUPPLEMENTAL_KEYS:
        # An unavailable adult entry must never overwrite the kitten LAD RI.
        if key == "AE_diametro_max" and is_feline_pediatric_context(species, age):
            continue
        if not _has_measurement(measurements.get(key)):
            continue
        annular = key in ("TAPSE", "MAPSE")
        issue = reference_population_issue(
            age=age, weight_kg=weight_kg, min_age_months=12, require_positive_weight=True,
            **({"min_weight_kg": 3.7, "max_weight_kg": 5.2} if annular else {}),
        )
        if (not issue and key == "Fracao_encurtamento_AE"
                and all(_has_measurement(measurements.get(diameter))
                        and float(str(measurements[diameter]).replace(",", ".")) > 0
                        for diameter in ("AE_diametro_max", "AE_diametro_min"))
                and measurements.get("AE_diametro_metodo") == "2d_eixo_longo_fim_sistole"
                and measurements.get("AE_funcao_metodo") == "felino_modo_m_eixo_curto"):
            issue = "As confirmações de técnica dos mesmos diâmetros atriais estão em conflito: LAD em 2D e função em modo M. Revise a aquisição antes de comparar a fração de encurtamento do AE."
        text, acquisition = "", ""
        if key == "TAPSE":
            instruction = "Confirme TAPSE por modo M anatômico em apical esquerdo de 4 câmaras, cursor paralelo à parede livre do VD, borda anterior e média de 5 ciclos."
            if measurements.get("TAPSE_metodo") == "felino_modo_m_anatomico_apical":
                text = "9,02 ± 2,18 mm"
                acquisition = "TAPSE: cursor paralelo à parede livre do VD"
        elif key == "MAPSE":
            instruction = "Confirme MAPSE por modo M anatômico em apical esquerdo de 4 câmaras e selecione anel lateral ou septal; borda anterior e média de 5 ciclos."
            if measurements.get("MAPSE_metodo") == "felino_modo_m_anatomico_apical_lateral":
                text = "5,89 ± 0,65 mm"
                acquisition = "MAPSE lateral: cursor paralelo à parede livre do VE"
            elif measurements.get("MAPSE_metodo") == "felino_modo_m_anatomico_apical_septal":
                text = "5,22 ± 0,59 mm"
                acquisition = "MAPSE septal: cursor paralelo ao septo interventricular"
        elif key == "AE_diametro_max":
            instruction = "Confirme diâmetro máximo do AE em 2D, eixo longo paraesternal direito de 4 câmaras, fim da sístole antes da abertura mitral."
            if measurements.get("AE_diametro_metodo") == "2d_eixo_longo_fim_sistole":
                text = "Mediana 14,8 mm (IIQ 13,6–15,6 mm)"
                acquisition = "Diâmetro máximo do AE por 2D em eixo longo paraesternal direito de 4 câmaras, no quadro anterior à abertura mitral"
        else:
            instruction = "Confirme a técnica da fração de encurtamento do AE: modo M em eixo curto na base cardíaca ou 2D em eixo longo de 4 câmaras, paraesternais direitos; borda interna e média de 3 ciclos."
            if measurements.get("AE_funcao_metodo") == "felino_modo_m_eixo_curto":
                text = "29,4 ± 4,5 %"
                acquisition = "FSAE por modo M em eixo curto paraesternal direito na base cardíaca"
            elif measurements.get("AE_funcao_metodo") == "felino_2d_eixo_longo":
                text = "29,4 ± 5,5 %"
                acquisition = "FSAE por 2D em eixo longo paraesternal direito de 4 câmaras; dimensões paralelas ao anel mitral, máxima no fim da sístole antes da abertura mitral e mínima no fim da diástole"
        if issue or not text:
            result[key] = {"text": "—", "source": "", "doi": "", "statistic": "", "bibliography": "",
                           "kind": "unconfirmed", "note": issue or instruction}
        else:
            note = ("Mediana e intervalo interquartil dos controles; não é intervalo individual de normalidade e não permite classificação automática. Sedação não especificada na publicação. Interpretar com os demais achados."
                    if key == "AE_diametro_max" else DESCRIPTIVE_NOTE)
            result[key] = {**(SPALLA if annular else MACHADO), "text": text,
                           "statistic": "median_iqr" if key == "AE_diametro_max" else "mean_sd", "kind": "descriptive",
                           "note": f"{SPALLA_POPULATION if annular else MACHADO_POPULATION}. {acquisition}. {note}"}
    return result
