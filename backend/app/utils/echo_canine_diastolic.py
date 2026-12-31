"""Method-specific canine diastolic evidence without inventing normal limits.

The published PW E RI95% remains neutral until its controls' age domain is
reconciled. Other cohorts provide descriptive statistics by method.
Disease-specific ROC cutoffs are consultation evidence without classification.
Acquisition confirmation does not substitute for current patient age/weight.
"""
from __future__ import annotations

import math
import unicodedata
from collections.abc import Mapping
from typing import Any

from app.utils.echo_reference_population import parse_echo_age_months, reference_population_issue
from app.utils.echo_diastolic_aliases import normalize_echo_diastolic_aliases
from app.utils.referencia_eco_defaults import normalizar_especie_referencia

CANINE_DIASTOLIC_KEYS = (
    "Onda_E", "Onda_A", "E_A", "TD", "TRIV", "E_TRIV", "e_doppler",
    "a_doppler", "doppler_tecidual_relacao", "E_E_linha",
)
PW_METHOD = "canino_nao_sedado_pw_apical"
PEREIRA_METHOD = "canino_2a6_anos_nao_sedado_pw_apical_fim_fluxo"
SCHOBER_METHOD = "canino_nao_sedado_pw_apical_schober"
SCHOBER_ECG_METHOD = "canino_nao_sedado_pw_apical_schober_ecg"
SCHOBER_CLICK_METHOD = "canino_nao_sedado_pw_apical_schober_clique"
SCHOBER_PW_METHODS = {SCHOBER_METHOD, SCHOBER_ECG_METHOD, SCHOBER_CLICK_METHOD}
LEGACY_PW_METHODS = {PW_METHOD, PEREIRA_METHOD}
PW_METHODS = LEGACY_PW_METHODS | SCHOBER_PW_METHODS
CHOI_METHOD = "canino_pw_anel_septal_choi"
WESS_SEPTAL_METHOD = "canino_pw_basal_septal_wess"
WESS_LATERAL_METHOD = "canino_pw_basal_lateral_wess"
TSAI_TDI_METHOD = "canino_espectral_anel_lateral_maltes_tsai"
STEPIEN_TDI_METHOD = "canino_tdi_basal_lateral_whippet_stepien"
VURUCU_TDI_METHOD = "canino_pw_anel_septal_buldogue_frances_vurucu"
CHOMPOOSAN = {
    "source": "Chompoosan et al. (2022)", "doi": "10.1111/jsap.13472",
    "bibliography": "Chompoosan et al. (2022). Epidemiology of heart disease in English Bull Terriers and echocardiographic characteristics of mitral valve abnormalities. Tabela 3: controles saudáveis de múltiplas raças. DOI: 10.1111/jsap.13472.",
}
PEREIRA = {
    "source": "Pereira et al. (2009)", "doi": "10.1590/S0100-736X2009000400003",
    "bibliography": "Pereira et al. (2009). Doppler transmitral e TRIV em 40 cães saudáveis não sedados: estatísticas descritivas. DOI: 10.1590/S0100-736X2009000400003.",
}
SCHOBER = {
    "source": "Schober e Luis Fuentes (2001)", "doi": "10.2460/ajvr.2001.62.1447",
    "bibliography": "Schober e Luis Fuentes (2001). Fluxo transmitral e TRIV por idade em 92 cães saudáveis. Tabela 1. DOI: 10.2460/ajvr.2001.62.1447.",
}
SCHOBER_CHF = {
    "source": "Schober et al. (2010)", "doi": "10.1111/j.1939-1676.2010.0592.x",
    "bibliography": "Schober et al. (2010). Detection of congestive heart failure in dogs by Doppler echocardiography. Tabelas 3 e 4. DOI: 10.1111/j.1939-1676.2010.0592.x.",
}
SCHOBER_POPULATION_NOTE = "92 cães clinicamente saudáveis, não sedados, com ritmo sinusal ou arritmia sinusal, 3 meses a 19 anos e 2–43 kg."
SCHOBER_TRIV_NOTE = "TRIV pela diferença entre o tempo de Q ao início de E e o tempo de Q ao clique de fechamento aórtico, em traçados distintos com ECG."
E_TRIV_ROC_NOTE = (
    "Cortes ROC para insuficiência cardíaca congestiva esquerda: 2,50 em 45 cães com doença mixomatosa mitral "
    "(sensibilidade 92%, especificidade 96%) e 1,88 em 18 cães com cardiomiopatia dilatada (100% e 91%). "
    "E em cm/s e TRIV em ms por Doppler pulsado apical esquerdo de 3 câmaras, do clique de fechamento aórtico ao início de E no mesmo traçado. "
    "Dados para consulta conforme cardiopatia e desfecho, sem classificação automática."
)
SCHOBER_POPULATION = {"min_age_months": 3, "max_age_months": 228, "min_weight_kg": 2, "max_weight_kg": 43}
# Table 1 reports P10–P90 within age groups. Ordered by descending minimum age.
SCHOBER_AGE_GROUPS = (
    (120, "10–19 anos", 8, {"Onda_E": "0,52–0,81 m/s", "Onda_A": "0,45–0,78 m/s", "E_A": "0,68–1,42", "TD": "73–98 ms", "TRIV": "41–73 ms"}),
    (72, "6 a <10 anos", 11, {"Onda_E": "0,52–0,82 m/s", "Onda_A": "0,45–0,70 m/s", "E_A": "0,98–1,70", "TD": "49–98 ms", "TRIV": "41–65 ms"}),
    (48, "4 a <6 anos", 13, {"Onda_E": "0,52–0,91 m/s", "Onda_A": "0,39–0,64 m/s", "E_A": "1,10–1,60", "TD": "54–110 ms", "TRIV": "43–63 ms"}),
    (24, "2 a <4 anos", 30, {"Onda_E": "0,54–0,92 m/s", "Onda_A": "0,35–0,67 m/s", "E_A": "0,93–1,86", "TD": "53–107 ms", "TRIV": "40–65 ms"}),
    (3, "3 meses a <2 anos", 30, {"Onda_E": "0,63–0,93 m/s", "Onda_A": "0,37–0,68 m/s", "E_A": "1,16–1,98", "TD": "53–79 ms", "TRIV": "31–62 ms"}),
)
CHOI = {
    "source": "Choi et al. (2013)", "doi": "10.4142/jvs.2013.14.1.85",
    "bibliography": "Choi et al. (2013). Doppler tecidual pulsado do anel mitral septal em 45 cães saudáveis: estatísticas descritivas. DOI: 10.4142/jvs.2013.14.1.85.",
}
WESS = {
    "source": "Wess et al. (2010)", "doi": "10.1111/j.1939-1676.2009.0460.x",
    "bibliography": "Wess et al. (2010). Doppler tecidual pulsado dos segmentos basais septal e lateral em 71 cães saudáveis: estatísticas descritivas. DOI: 10.1111/j.1939-1676.2009.0460.x.",
}
TSAI = {
    "source": "Tsai et al. (2021)", "doi": "10.4142/jvs.2021.22.e60",
    "bibliography": "Tsai et al. (2021). Echocardiographic parameters and indices in 23 healthy Maltese dogs. Tabela 3. DOI: 10.4142/jvs.2021.22.e60.",
}
STEPIEN = {
    "source": "Stepien et al. (2023)", "doi": "10.1111/jvim.16691",
    "bibliography": "Stepien et al. (2023). Echocardiographic values for normal conditioned and unconditioned North American whippets. Tabelas 1–3. DOI: 10.1111/jvim.16691.",
}
VURUCU = {
    "source": "Vurucu et al. (2021)", "doi": "10.1111/vru.12997",
    "bibliography": "Vurucu et al. (2021). An echocardiographic study of breed-specific reference ranges in healthy French Bulldogs. Tabela 4. DOI: 10.1111/vru.12997.",
}
TDI_STUDY_BREEDS = {
    TSAI["doi"]: {"maltes", "maltese"},
    STEPIEN["doi"]: {"whippet"},
    VURUCU["doi"]: {"buldogue frances", "bulldog frances", "french bulldog"},
}
FUSION = {
    "source": "Schober et al. (2010)", "doi": "10.1111/j.1939-1676.2010.0592.x",
    "bibliography": "Schober et al. (2010). Detection of congestive heart failure in dogs by Doppler echocardiography. Medidas dependentes de ondas individualizadas; sem adoção de limiar diagnóstico genérico. DOI: 10.1111/j.1939-1676.2010.0592.x.",
}


def _positive(value: Any) -> bool:
    if isinstance(value, bool):
        return False
    try:
        value = float(str(value).strip().replace(",", "."))
    except (ValueError, TypeError):
        return False
    return math.isfinite(value) and value > 0


def _unconfirmed(note: str) -> dict[str, Any]:
    return {"text": "", "kind": "unconfirmed", "source": "", "doi": "",
            "statistic": "", "bibliography": "", "note": note}


def _description(text: str, source: Mapping[str, str], note: str) -> dict[str, Any]:
    return {**source, "text": text, "kind": "descriptive", "statistic": "mean_sd", "note": note}


def _tdi_consultation(text: str, source: Mapping[str, str], note: str, statistic: str) -> dict[str, Any]:
    return {**source, "text": text, "kind": "descriptive", "statistic": statistic, "note": note}


def _tissue_breed_issue(doi: str, breed: Any) -> str | None:
    accepted = TDI_STUDY_BREEDS.get(doi)
    if not accepted:
        return None
    name = ""
    if isinstance(breed, str):
        unaccented = "".join(char for char in unicodedata.normalize("NFKD", breed) if not unicodedata.combining(char))
        name = " ".join(unaccented.lower().split())
    if not name:
        return "Informe a raça no cadastro do paciente para confirmar a população do estudo."
    return None if name in accepted else "Raça cadastrada fora da população adotada para este estudo."


def _fusion(text: str, note: str) -> dict[str, Any]:
    return {**FUSION, "text": text, "kind": "uninterpretable", "statistic": "", "note": note}


def canine_diastolic_references(measurements: Mapping[str, Any], species: Any, *, age: Any = None, weight_kg: Any = None,
                                breed: Any = None) -> dict[str, dict[str, Any]]:
    """Return only explicitly confirmed evidence, independent of a weight catalog.

    Method enums confirm the technique and study population; no method is
    inferred from numeric values. Fusion affects presentation, never history.
    """
    if normalizar_especie_referencia(species) != "Canina":
        return {}
    measurements = normalize_echo_diastolic_aliases(measurements)
    references = {
        key: _unconfirmed("Confirme a técnica, a população aplicável e a separação das ondas para consultar os dados publicados")
        for key in CANINE_DIASTOLIC_KEYS if _positive(measurements.get(key))
    }
    method = measurements.get("Diastolica_metodo")
    separated = measurements.get("Diastolica_ondas") == "separadas"
    if method in LEGACY_PW_METHODS and separated and "Onda_E" in references:
        references["Onda_E"] = {
            **CHOMPOOSAN, "text": "IR95%: 0,51-1,10 m/s", "kind": "descriptive",
            "statistic": "reference_interval_95",
            "note": "120 cães saudáveis de 19 raças, não sedados, sem medicação cardioativa; Doppler pulsado apical de 4 câmaras, nas pontas mitrais; ondas separadas; FC observada 55-171 bpm. Domínio etário dos controles não reconciliado; consulta do RI publicado sem limites aplicáveis e sem classificação automática. Não é média ± DP nem determina diagnóstico.",
        }
    if method == PEREIRA_METHOD:
        cohort = "40 cães saudáveis não sedados, 2-6 anos, 4,2-37,4 kg; Doppler pulsado apical nas pontas mitrais; média ± DP, sem intervalo individual"
        if separated:
            for key, text in {
                "Onda_A": "Média ± DP: 0,487 ± 0,062 m/s",
                "E_A": "Média ± DP: 1,533 ± 0,198",
                "TD": "Média ± DP: 88,7 ± 9,2 ms",
            }.items():
                if key in references:
                    references[key] = _description(text, PEREIRA, cohort + "; ondas separadas")
        if "TRIV" in references:
            references["TRIV"] = _description("Média ± DP: 80 ± 9 ms", PEREIRA,
                cohort + "; TRIV: fim do fluxo aórtico até início do fluxo mitral, vista apical de 5 câmaras")
    if method in SCHOBER_PW_METHODS:
        months = parse_echo_age_months(age)
        group = next((item for item in SCHOBER_AGE_GROUPS if months is not None and months >= item[0]), None)
        issue = reference_population_issue(age=age, weight_kg=weight_kg, **SCHOBER_POPULATION)
        keys = ["Onda_E", "Onda_A", "E_A", "TD"] if separated else []
        if method == SCHOBER_ECG_METHOD:
            keys.append("TRIV")
        for key in keys:
            if key not in references:
                continue
            if issue:
                references[key]["note"] = f"{SCHOBER['source']}: {issue}"
            elif group:
                _, label, size, values = group
                technique = SCHOBER_TRIV_NOTE if key == "TRIV" else "Doppler pulsado transmitral apical esquerdo de 4 câmaras, ondas separadas."
                references[key] = {**SCHOBER, "text": f"P10–P90: {values[key]}", "kind": "descriptive",
                                   "statistic": "percentile_10_90",
                                   "note": f"{SCHOBER_POPULATION_NOTE} Grupo {label} (n={size}). {technique} "
                                           "Faixa descritiva central de 80% da amostra, sem classificação automática. "
                                           "Idade, frequência cardíaca e peso influenciam parte das medidas."}
    if "E_TRIV" in references:
        if method == SCHOBER_CLICK_METHOD and separated:
            references["E_TRIV"] = {**SCHOBER_CHF, "text": "Consultar cortes por cardiopatia",
                                     "kind": "descriptive", "statistic": "disease_roc_cutoff", "note": E_TRIV_ROC_NOTE}
        else:
            references["E_TRIV"]["note"] = (
                "Os estudos de E/TRIV publicaram cortes por cardiopatia. Para consultar Schober (2010), confirme ondas "
                "separadas e TRIV pelo clique de fechamento aórtico em traçado Doppler pulsado simultâneo."
            )

    tdi_method = measurements.get("TDI_metodo")
    tdi_separated = measurements.get("TDI_ondas") == "separadas"
    if tdi_separated and tdi_method == CHOI_METHOD:
        cohort = "45 cães saudáveis não sedados, 1-9,6 anos, 1,3-14 kg; Doppler tecidual pulsado do anel mitral septal; ondas separadas; dados descritivos"
        for key, text in {
            "e_doppler": "Média ± DP: 0,0658 ± 0,0181 m/s",
            "a_doppler": "Média ± DP: 0,0510 ± 0,0200 m/s",
            "doppler_tecidual_relacao": "Média ± DP: 1,40 ± 0,40",
            "E_E_linha": "Média ± DP: 10,94 ± 3,27",
        }.items():
            if key in references and (key != "E_E_linha" or (separated and method in PW_METHODS)):
                references[key] = _description(text, CHOI, cohort)
    elif tdi_separated and tdi_method in {WESS_SEPTAL_METHOD, WESS_LATERAL_METHOD}:
        septal = tdi_method == WESS_SEPTAL_METHOD
        site = "septal" if septal else "lateral"
        cohort = f"71 cães saudáveis não sedados, 1-14 anos, 3-55 kg; Doppler tecidual pulsado no segmento basal {site}, volume de amostra 5 mm, apical de 4 câmaras; ondas separadas; dados descritivos"
        for key, text in {
            "e_doppler": "Média ± DP: 0,0741 ± 0,0146 m/s" if septal else "Média ± DP: 0,1041 ± 0,0294 m/s",
            "a_doppler": "Média ± DP: 0,0716 ± 0,0208 m/s" if septal else "Média ± DP: 0,0906 ± 0,0247 m/s",
        }.items():
            if key in references:
                references[key] = _description(text, WESS, cohort)
    elif tdi_separated and tdi_method == TSAI_TDI_METHOD:
        cohort = "23 cães Maltês saudáveis, 7–67 meses, 1,5–5,1 kg; Doppler tecidual espectral no anel mitral lateral, vista apical esquerda de 4 câmaras; raça e técnica confirmadas na seleção"
        for key, text in {
            "e_doppler": "Média ± DP: 0,0804 ± 0,0122 m/s",
            "a_doppler": "Média ± DP: 0,0583 ± 0,0103 m/s",
            "doppler_tecidual_relacao": "Média ± DP: 1,40 ± 0,19",
            "E_E_linha": "Média ± DP: 9,13 ± 1,86",
        }.items():
            if key in references and (key != "E_E_linha" or (separated and method in PW_METHODS)):
                references[key] = _description(text, TSAI, cohort)
    elif tdi_separated and tdi_method == STEPIEN_TDI_METHOD:
        cohort = "100 Whippets norte-americanos saudáveis, 0,4–9 anos, 9,8–22,2 kg; 99 medições de cada onda em vista apical esquerda de 3 câmaras, segmento basal do VE junto ao anel mitral lateral. A tabela não especifica se o TDI foi pulsado ou colorido"
        if "e_doppler" in references:
            references["e_doppler"] = _tdi_consultation(
                "IR95%: 0,07–0,29 m/s", STEPIEN,
                f"{cohort}. Consulta do IR95% publicado para essa população, sem classificação automática.",
                "reference_interval_95",
            )
        if "a_doppler" in references:
            references["a_doppler"] = _tdi_consultation(
                "Mediana: 0,09 m/s", STEPIEN,
                f"{cohort}. O IR95% de a' foi publicado sem intervalo de confiança dos limites; a mediana é apresentada como estatística descritiva.",
                "median",
            )
    elif tdi_separated and tdi_method == VURUCU_TDI_METHOD:
        cohort = "42 Buldogues Franceses saudáveis, 1–10 anos; Doppler tecidual pulsado no anel mitral septal em vista apical esquerda de 4 câmaras. Raça e técnica confirmadas na seleção. Consulta do IR95% publicado para essa população, sem classificação automática."
        for key, text in {
            "e_doppler": "IR95%: 0,06–0,10 m/s",
            "a_doppler": "IR95%: 0,03–0,09 m/s",
            "doppler_tecidual_relacao": "IR95%: 0,78–1,84",
        }.items():
            if key in references:
                references[key] = _tdi_consultation(text, VURUCU, cohort, "reference_interval_95")
    domains = {
        PEREIRA["doi"]: {"min_age_months": 24, "max_age_months": 72, "min_weight_kg": 4.2, "max_weight_kg": 37.4},
        CHOI["doi"]: {"min_age_months": 12, "max_age_months": 115.2, "min_weight_kg": 1.3, "max_weight_kg": 14},
        WESS["doi"]: {"min_age_months": 12, "max_age_months": 168, "min_weight_kg": 3, "max_weight_kg": 55},
        TSAI["doi"]: {"min_age_months": 7, "max_age_months": 67, "min_weight_kg": 1.5, "max_weight_kg": 5.1},
        STEPIEN["doi"]: {"min_age_months": 4.8, "max_age_months": 108, "min_weight_kg": 9.8, "max_weight_kg": 22.2},
        VURUCU["doi"]: {"min_age_months": 12, "max_age_months": 120},
    }
    for key, reference in list(references.items()):
        doi = reference["doi"]
        domain = domains.get(doi)
        issue = (reference_population_issue(age=age, weight_kg=weight_kg, **domain) if domain else None) or _tissue_breed_issue(doi, breed)
        if issue:
            references[key] = {"text": "", "source": "", "doi": "", "statistic": "", "bibliography": "",
                               "kind": "unconfirmed", "note": f"{reference['source']}: {issue}"}
    if measurements.get("Diastolica_ondas") == "fundidas":
        for key in ("Onda_E", "Onda_A", "E_A", "TD", "E_E_linha", "E_TRIV"):
            references[key] = _fusion("Fusão E/A: sem comparação", "Componente transmitral E não individualizado; interpretar o conjunto do exame")
    if measurements.get("TDI_ondas") == "fundidas":
        for key in ("e_doppler", "a_doppler", "doppler_tecidual_relacao", "E_E_linha"):
            references[key] = _fusion("Fusão e'/a': sem comparação", "Picos teciduais não individualizados; não substituir o pico fundido por e' ou a'")
    return references


def canine_diastolic_notes(measurements: Mapping[str, Any], species: Any, *, age: Any = None, weight_kg: Any = None,
                           breed: Any = None) -> list[str]:
    references = canine_diastolic_references(measurements, species, age=age, weight_kg=weight_kg, breed=breed)
    if not references:
        return []
    notes: list[str] = []
    notes.extend(dict.fromkeys(ref["note"] for ref in references.values()
                              if ref.get("kind") == "unconfirmed" and
                              ("população adotada" in ref.get("note", "") or "confirmar a população do estudo" in ref.get("note", ""))))
    schober_flow = next((references[key] for key in ("Onda_E", "Onda_A", "E_A", "TD")
                         if references.get(key, {}).get("doi") == SCHOBER["doi"]), None)
    schober_triv = references.get("TRIV", {})
    if schober_flow:
        notes.append(f"{SCHOBER['source']}: {schober_flow['note']}")
    if schober_triv.get("doi") == SCHOBER["doi"]:
        notes.append(SCHOBER_TRIV_NOTE if schober_flow else f"{SCHOBER['source']}: {schober_triv['note']}")
    if references.get("E_TRIV", {}).get("statistic") == "disease_roc_cutoff":
        notes.append(f"{SCHOBER_CHF['source']}: {E_TRIV_ROC_NOTE}")
    if references.get("Onda_E", {}).get("doi") == CHOMPOOSAN["doi"]:
        notes.append("Onda E: IR95% de Chompoosan et al. (2022), controles saudáveis de 120 cães de 19 raças, não sedados e sem medicação cardioativa; Doppler pulsado apical de 4 câmaras, amostra nas pontas mitrais, ondas separadas e FC no domínio observado de 55-171 bpm. Domínio etário dos controles não reconciliado: consulta do RI sem classificação automática e sem limites individuais aplicáveis.")
    if any(ref.get("statistic") == "mean_sd" for ref in references.values()):
        notes.append("Diastólica: dados de consulta expressos como média ± DP, conforme técnica e população dos estudos; não constituem limites individuais de normalidade. Interpretar com idade, frequência cardíaca e demais achados.")
    for source, note in (
        (PEREIRA, "Pereira et al. (2009): 40 cães saudáveis não sedados, 2-6 anos e 4,2-37,4 kg. No estudo, o fluxo transmitral foi medido por Doppler pulsado apical de 4 câmaras, nas pontas mitrais, com ondas separadas; o TRIV foi obtido do fim do fluxo aórtico ao início mitral em vista apical de 5 câmaras."),
        (CHOI, "TDI septal: Choi et al. (2013), 45 cães saudáveis não sedados, 1-9,6 anos e 1,3-14 kg; Doppler tecidual pulsado do anel mitral septal. Não intercambiar com anel lateral ou segmento basal."),
        (WESS, "TDI basal: Wess et al. (2010), 71 cães saudáveis não sedados, 1-14 anos e 3-55 kg; Doppler tecidual pulsado nos segmentos basais, amostra de 5 mm. Não intercambiar com Doppler tecidual colorido ou medida anular genérica."),
        (TSAI, "TDI anular lateral: Tsai et al. (2021), 23 cães Maltês saudáveis de 7–67 meses e 1,5–5,1 kg, vista apical esquerda de 4 câmaras. Raça e técnica confirmadas na seleção. Dados descritivos para consulta."),
        (STEPIEN, "TDI basal lateral: Stepien et al. (2023), 100 Whippets norte-americanos saudáveis (0,4–9 anos; 9,8–22,2 kg), 99 medições de cada onda, vista apical esquerda de 3 câmaras. A tabela informa sítio e janela do TDI. Modalidade pulsada ou colorida não especificada. IR95% de e' e mediana de a' para consulta."),
        (VURUCU, "TDI anular septal: Vurucu et al. (2021), 42 Buldogues Franceses saudáveis de 1–10 anos, Doppler tecidual pulsado apical esquerdo de 4 câmaras. Raça e técnica confirmadas na seleção. IR95% para consulta."),
    ):
        if any(ref.get("doi") == source["doi"] for ref in references.values()):
            notes.append(note)
    if measurements.get("Diastolica_ondas") == "fundidas":
        notes.append("Ondas E/A transmitrais fundidas: picos e índices dependentes de E/A não são interpretados como ondas separadas. Doppler tecidual avaliado independentemente.")
    if measurements.get("TDI_ondas") == "fundidas":
        notes.append("Ondas e'/a' teciduais fundidas: picos e índices dependentes de e'/a' não são interpretados como ondas separadas.")
    return notes
