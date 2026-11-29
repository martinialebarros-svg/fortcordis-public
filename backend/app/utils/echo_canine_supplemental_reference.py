"""Canine publication evidence, separate from an editable weight catalogue."""
from __future__ import annotations

import math
import re
from collections.abc import Mapping
from typing import Any

from app.utils.echo_reference_population import reference_population_issue
from app.utils.referencia_eco_defaults import normalizar_especie_referencia

CANINE_SUPPLEMENTAL_KEYS = ("DIVEd_normalizado", "Vmax_pulmonar", "Vmax_aorta")
CANINE_PULMONARY_FLOW_METHOD = "petrus2010_pw_esquerda_cranial"
CORNELL = {
    "source": "Cornell et al. (2004)", "doi": "10.1111/j.1939-1676.2004.tb02551.x",
    "bibliography": "Cornell et al. (2004). Allometric Scaling of M-Mode Cardiac Measurements in Normal Adult Dogs. Tabela 3. DOI: 10.1111/j.1939-1676.2004.tb02551.x.",
}
PETRUS = {
    "source": "Petrus et al. (2010)", "doi": "10.1590/S0100-736X2010000700013",
    "bibliography": "Petrus et al. (2010). Avaliação dos fluxos das valvas aórtica e pulmonar com ecocardiografia Doppler pulsátil em cães clinicamente sadios. Quadro 2: fluxo pulmonar. DOI: 10.1590/S0100-736X2010000700013.",
}
CORNELL_NOTE = "Intervalo de predição de 95% para DIVEd[cm]/peso[kg]^0,294; 494 cães adultos, 2,2–95 kg, incluindo 60 sedados. O corte de 12 meses é uma política conservadora do sistema; extremos etários não publicados. Exige modo M e índice compatível com a fórmula. Não é um limiar diagnóstico."
PETRUS_NOTE = "30 cães saudáveis, não sedados, 2–7 anos, 4,4–33,3 kg; PW paraesternal esquerda cranial na via de saída do VD, amostra dentro da artéria pulmonar próxima às cúspides; média de 3–5 ciclos, correção angular quando necessária. Média ± DP; não é intervalo individual de normalidade nem permite classificação automática."
AORTIC_ISSUE = "Sem comparador aórtico adotado: Petrus (2010) apresenta valores inconsistentes entre resumo e Quadro 2. Não aplicar automaticamente uma das versões nem usar o fluxo pulmonar como substituto."


def _decimal(value: Any) -> float | None:
    if isinstance(value, bool) or not isinstance(value, (int, float, str)):
        return None
    text = str(value).strip()
    if not re.fullmatch(r"(?:\d+(?:[.,]\d+)?|[.,]\d+)", text, flags=re.ASCII):
        return None
    number = float(text.replace(",", "."))
    return number if math.isfinite(number) and number >= 0 else None


def _unavailable(note: str) -> dict[str, Any]:
    return {"text": "—", "source": "", "doi": "", "statistic": "", "bibliography": "", "kind": "unconfirmed", "note": note}


def canine_supplemental_references(
    measurements: Mapping[str, Any], species: Any, *, age: Any = None, weight_kg: Any = None,
) -> dict[str, dict[str, Any]]:
    """Lengths must already be report-normalized to mm, ambiguity excluded.

    Origin-unit flags do not reconvert DIVEd. No patient values are derived or
    mutated here. Adult >=12 months is application policy, not a published
    chronological boundary. Mean +/- SD never becomes individual limits.
    """
    if normalizar_especie_referencia(species) != "Canina":
        return {}
    result = {}
    for key in CANINE_SUPPLEMENTAL_KEYS:
        measured = _decimal(measurements.get(key))
        if measured is None:
            continue
        if key == "Vmax_aorta":
            result[key] = _unavailable(AORTIC_ISSUE)
            continue
        normalized = key == "DIVEd_normalizado"
        weight = _decimal(weight_kg)
        issue = reference_population_issue(age=age, weight_kg=weight_kg, **(
            {"min_age_months": 12, "min_weight_kg": 2.2, "max_weight_kg": 95} if normalized else
            {"min_age_months": 24, "max_age_months": 84, "min_weight_kg": 4.4, "max_weight_kg": 33.3}
        ))
        if not issue and (weight is None or weight <= 0):
            issue = "Informe peso positivo e finito em formato decimal para confirmar a população do estudo."
        if normalized:
            if not issue and measurements.get("VE_tecnica_relatorio") != "modo_m":
                issue = "Confirme a aquisição por modo M; a referência de Cornell não se aplica ao DIVEd em 2D."
            diameter = _decimal(measurements.get("DIVEd"))
            if not issue and (diameter is None or diameter <= 0 or measured <= 0):
                issue = "Confirme DIVEd positivo, com unidade resolvida em mm, e o índice normalizado."
            if not issue and diameter is not None and weight is not None:
                calculated = diameter / 10 / weight ** 0.294
                if not math.isfinite(calculated) or abs(measured - calculated) > 0.005000001:
                    issue = "Índice registrado incompatível com DIVEd[cm]/peso[kg]^0,294; confira medida, unidade, peso e fórmula antes da comparação."
            result[key] = _unavailable(issue) if issue else {
                **CORNELL, "text": "IP95%: 1,27–1,85", "statistic": "prediction_interval_95", "kind": "reference_interval",
                "min": 1.27, "max": 1.85, "note": CORNELL_NOTE,
            }
        else:
            if not issue and measurements.get("Pulmonar_fluxo_metodo") != CANINE_PULMONARY_FLOW_METHOD:
                issue = "Confirme cão não sedado e PW paraesternal esquerda cranial, amostra intrapulmonar próxima às cúspides; outras janelas e Doppler contínuo não são intercambiáveis."
            result[key] = _unavailable(issue) if issue else {
                **PETRUS, "text": "0,95 ± 0,18 m/s", "statistic": "mean_sd", "kind": "descriptive", "note": PETRUS_NOTE,
            }
    return result
