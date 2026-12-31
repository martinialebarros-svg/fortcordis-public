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
PUG_AORTA_METHOD = "pug_aorta_sueco_nao_sedado"
PUG_TEICHHOLZ_METHOD = "pug_teichholz_modo_m_papilares"
CANINE_LA_DIAMETER_METHOD = "canino_2d_eixo_curto_treibert"
CANINE_TEICHHOLZ_METHOD = "canino_teichholz_modo_m_serres"
TREIBERT = {
    "source": "Treibert et al. (2024)", "doi": "10.1016/j.jvc.2024.02.005",
    "bibliography": "Treibert et al. (2024). Reference intervals for various measurements of canine left atrial size and function. Tabelas 1 e 2, LADsax-max. DOI: 10.1016/j.jvc.2024.02.005.",
}
HANSSON = {
    "source": "Hansson et al. (2002)", "doi": "10.1111/j.1740-8261.2002.tb01051.x",
    "bibliography": "Hansson et al. (2002). Left atrial to aortic root indices using two-dimensional and M-mode echocardiography in Cavalier King Charles spaniels with and without left atrial enlargement. DOI: 10.1111/j.1740-8261.2002.tb01051.x.",
}
WIEGEL = {
    "source": "Wiegel et al. (2022)", "doi": "10.1186/s12917-022-03348-8",
    "bibliography": "Wiegel et al. (2022). Reference ranges for standard-echocardiography in pugs. Tabelas 2 e 4 e suplemento 1. DOI: 10.1186/s12917-022-03348-8.",
}
ROMITO = {
    "source": "Romito et al. (2023)", "doi": "10.5455/OVJ.2023.v13.i8.2",
    "bibliography": "Romito et al. (2023). Echocardiographic values in healthy Pugs: Effect of body weight, age, and sex. Tabelas 1 e 2. DOI: 10.5455/OVJ.2023.v13.i8.2.",
}
ROMITO_VOLUMES = {"VDF": "12,5–31,9 mL (Pug · consulta)", "VSF": "2,8–14,9 mL (Pug · consulta)"}
ROMITO_NOTE = "Intervalo publicado em 86 Pugs aparentemente saudáveis, não sedados, de 1–16 anos e 3–13 kg. Teichholz em modo M guiado por 2D, eixo curto paraesternal direito ao nível dos músculos papilares. O VSF variou com a idade na coorte. Valores para consulta, sem classificação automática."
WIEGEL_NOTE = "IP95% em 51 Pugs não sedados, de 2–10,5 anos e 6–12,4 kg, sem cardiopatia identificada. A coorte incluiu Pugs com síndrome obstrutiva das vias respiratórias dos braquicefálicos. Raiz aórtica em 2D pelo método sueco, eixo curto paraesternal direito, no primeiro quadro com a valva aórtica fechada."
SERRES = {
    "source": "Serres et al. (2008)", "doi": "10.1111/j.1939-1676.2008.0097.x",
    "bibliography": "Serres et al. (2008). Comparison of 3 ultrasound methods for quantifying left ventricular systolic function. Tabelas 2 e 3, controles saudáveis. DOI: 10.1111/j.1939-1676.2008.0097.x.",
}
SERRES_VOLUMES = {"VDF": "80,4 ± 18,6 mL/m² (VDF indexado)", "VSF": "23,4 ± 7,3 mL/m² (VSF indexado)"}
SERRES_NOTE = "Média ± DP dos volumes indexados à superfície corporal em 24 cães saudáveis acordados, 2–10 anos e 2–14 kg. Teichholz a partir de modo M guiado por 2D, eixo curto paraesternal direito. Os dados em mL/m² são para consulta; os volumes registrados estão em mL."
TREIBERT_NOTE = "IP95% para diâmetro máximo do AE em 2D, eixo curto paraesternal direito na base cardíaca, no primeiro quadro após o fechamento aórtico. Estudo com cães saudáveis não sedados, 1–14,1 anos e 1,7–64,5 kg, escore corporal 4–6/9 (n=201). Limites estimados por 10 × (0,76 a 1,15) × peso[kg]^0,35 e arredondados ao milímetro, como na tabela por peso."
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
    measurements: Mapping[str, Any], species: Any, *, age: Any = None, weight_kg: Any = None, breed: Any = None,
) -> dict[str, dict[str, Any]]:
    """Lengths must already be report-normalized to mm, ambiguity excluded.

    Origin-unit flags do not reconvert DIVEd. No patient values are derived or
    mutated here. Adult >=12 months is application policy, not a published
    chronological boundary. Mean +/- SD never becomes individual limits.
    """
    if normalizar_especie_referencia(species) != "Canina":
        return {}
    result = {}
    pug = isinstance(breed, str) and breed.strip().lower() == "pug"
    aorta = (_decimal(measurements.get("Aorta")) or 0) > 0
    cavalier = isinstance(breed, str) and breed.strip().lower() == "cavalier king charles spaniel"
    if aorta and pug:
        issue = reference_population_issue(age=age, weight_kg=weight_kg, min_age_months=24, max_age_months=126,
                                           min_weight_kg=6, max_weight_kg=12.4)
        if measurements.get("Aorta_metodo") != PUG_AORTA_METHOD:
            result["Aorta"] = _unavailable("Confirme a aquisição da raiz aórtica pelo método sueco em Pug não sedado para aplicar o intervalo de Wiegel.")
        else:
            result["Aorta"] = _unavailable(issue) if issue else {
                **WIEGEL, "text": "IP95%: 11–19,2 mm (Pug)", "statistic": "prediction_interval_95",
                "kind": "reference_interval", "min": 11, "max": 19.2, "note": WIEGEL_NOTE,
            }
    elif aorta and cavalier and measurements.get("AE_Ao_metodo") == "2d_eixo_curto_diastole_inicial_sueco":
        issue = reference_population_issue(age=age, weight_kg=weight_kg, min_age_months=18, max_age_months=138,
                                           min_weight_kg=5.5, max_weight_kg=11.9)
        result["Aorta"] = _unavailable(issue) if issue else {
            **HANSSON, "text": "18,4 ± 2,5 mm (Cavalier King Charles Spaniel)", "statistic": "mean_sd",
            "kind": "descriptive",
            "note": "Consulta à coorte de 56 Cavalier King Charles Spaniels saudáveis, não sedados, 1,5–11,5 anos e 5,5–11,9 kg. Raiz aórtica em 2D pelo método sueco, eixo curto paraesternal direito, no início da diástole. Média ± DP específica da raça (Tabela 3).",
        }
    if (_decimal(measurements.get("Atrio_esquerdo")) or 0) > 0:
        weight = _decimal(weight_kg)
        issue = reference_population_issue(age=age, weight_kg=weight_kg, min_age_months=12, max_age_months=169.2,
                                           min_weight_kg=1.7, max_weight_kg=64.5)
        if measurements.get("AE_diametro_metodo") != CANINE_LA_DIAMETER_METHOD:
            result["Atrio_esquerdo"] = _unavailable("Confirme a aquisição do diâmetro máximo do AE em eixo curto para usar o intervalo de Treibert.")
        elif issue or weight is None:
            result["Atrio_esquerdo"] = _unavailable(issue or "Informe peso em formato decimal para calcular o intervalo.")
        else:
            scale = 10 * weight ** 0.35
            minimum, maximum = math.floor(0.76 * scale + 0.5), math.floor(1.15 * scale + 0.5)
            result["Atrio_esquerdo"] = {
                **TREIBERT, "text": f"IP95%: {minimum}–{maximum} mm", "statistic": "prediction_interval_95",
                "kind": "reference_interval", "min": minimum, "max": maximum, "note": TREIBERT_NOTE,
            }
    for key, text in SERRES_VOLUMES.items():
        if (_decimal(measurements.get(key)) or 0) <= 0:
            continue
        if (measurements.get("VE_tecnica_relatorio") != "2d"
                and measurements.get("VE_volumes_metodo") == PUG_TEICHHOLZ_METHOD and pug):
            issue = reference_population_issue(age=age, weight_kg=weight_kg, min_age_months=12, max_age_months=192,
                                               min_weight_kg=3, max_weight_kg=13)
            result[key] = _unavailable(issue) if issue else {
                **ROMITO, "text": ROMITO_VOLUMES[key], "statistic": "reference_interval_95",
                "kind": "descriptive", "note": ROMITO_NOTE,
            }
            continue
        issue = reference_population_issue(age=age, weight_kg=weight_kg, min_age_months=24, max_age_months=120,
                                           min_weight_kg=2, max_weight_kg=14)
        if measurements.get("VE_tecnica_relatorio") == "2d" or measurements.get("VE_volumes_metodo") != CANINE_TEICHHOLZ_METHOD:
            result[key] = _unavailable("Confirme Teichholz em modo M para consultar os valores indexados de Serres.")
        else:
            result[key] = _unavailable(issue) if issue else {
                **SERRES, "text": text, "statistic": "mean_sd", "kind": "descriptive", "note": SERRES_NOTE,
            }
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
