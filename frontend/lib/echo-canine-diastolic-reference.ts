import { parseEchoAgeMonths, referencePopulationIssue, type EchoReferencePopulationContext, type EchoReferencePopulation } from "./echo-reference-population";
import { normalizeEchoSpecies } from "./echo-species";
import { canonicalFelineDiastolicKey, FELINE_DIASTOLIC_KEYS } from "./echo-feline-diastolic-reference";
import type { EchoDiastolicReference } from "./echo-diastolic-reference-types";

const CHOMPOOSAN = {
  source: "Chompoosan et al. (2022)", doi: "10.1111/jsap.13472",
  bibliography: "Chompoosan et al. (2022). Epidemiology of heart disease in English Bull Terriers and echocardiographic characteristics of mitral valve abnormalities. Tabela 3: controles saudáveis de múltiplas raças. DOI: 10.1111/jsap.13472.",
};
const PEREIRA = {
  source: "Pereira et al. (2009)", doi: "10.1590/S0100-736X2009000400003",
  bibliography: "Pereira et al. (2009). Doppler transmitral e TRIV em cães saudáveis. DOI: 10.1590/S0100-736X2009000400003.",
};
const SCHOBER = {
  source: "Schober e Luis Fuentes (2001)", doi: "10.2460/ajvr.2001.62.1447",
  bibliography: "Schober e Luis Fuentes (2001). Fluxo transmitral e TRIV por idade em 92 cães saudáveis. Tabela 1. DOI: 10.2460/ajvr.2001.62.1447.",
};
const SCHOBER_CHF = {
  source: "Schober et al. (2010)", doi: "10.1111/j.1939-1676.2010.0592.x",
  bibliography: "Schober et al. (2010). Detection of congestive heart failure in dogs by Doppler echocardiography. Tabelas 3 e 4. DOI: 10.1111/j.1939-1676.2010.0592.x.",
};
const E_TRIV_ROC_NOTE = "Cortes ROC para insuficiência cardíaca congestiva esquerda: 2,50 em 45 cães com doença mixomatosa mitral (sensibilidade 92%, especificidade 96%) e 1,88 em 18 cães com cardiomiopatia dilatada (100% e 91%). E em cm/s e TRIV em ms por Doppler pulsado apical esquerdo de 3 câmaras, do clique de fechamento aórtico ao início de E no mesmo traçado. Dados para consulta conforme cardiopatia e desfecho, sem classificação automática.";
const SCHOBER_TRIV_NOTE = "TRIV pela diferença entre o tempo de Q ao início de E e o tempo de Q ao clique de fechamento aórtico, em traçados distintos com ECG.";
const SCHOBER_POPULATION = { minAgeMonths: 3, maxAgeMonths: 228, minWeightKg: 2, maxWeightKg: 43 };
// Table 1 reports P10–P90 within each age group, not a 95% individual interval.
const SCHOBER_AGE_GROUPS = [
  { fromMonths: 120, label: "10–19 anos", n: 8, Onda_E: "0,52–0,81 m/s", Onda_A: "0,45–0,78 m/s", E_A: "0,68–1,42", TD: "73–98 ms", TRIV: "41–73 ms" },
  { fromMonths: 72, label: "6 a <10 anos", n: 11, Onda_E: "0,52–0,82 m/s", Onda_A: "0,45–0,70 m/s", E_A: "0,98–1,70", TD: "49–98 ms", TRIV: "41–65 ms" },
  { fromMonths: 48, label: "4 a <6 anos", n: 13, Onda_E: "0,52–0,91 m/s", Onda_A: "0,39–0,64 m/s", E_A: "1,10–1,60", TD: "54–110 ms", TRIV: "43–63 ms" },
  { fromMonths: 24, label: "2 a <4 anos", n: 30, Onda_E: "0,54–0,92 m/s", Onda_A: "0,35–0,67 m/s", E_A: "0,93–1,86", TD: "53–107 ms", TRIV: "40–65 ms" },
  { fromMonths: 3, label: "3 meses a <2 anos", n: 30, Onda_E: "0,63–0,93 m/s", Onda_A: "0,37–0,68 m/s", E_A: "1,16–1,98", TD: "53–79 ms", TRIV: "31–62 ms" },
] as const;
const CHOI = {
  source: "Choi et al. (2013)", doi: "10.4142/jvs.2013.14.1.85",
  bibliography: "Choi et al. (2013). Doppler tecidual pulsado do anel mitral septal em cães saudáveis. DOI: 10.4142/jvs.2013.14.1.85.",
};
const WESS = {
  source: "Wess et al. (2010)", doi: "10.1111/j.1939-1676.2009.0460.x",
  bibliography: "Wess et al. (2010). Doppler tecidual pulsado e colorido em cães saudáveis. DOI: 10.1111/j.1939-1676.2009.0460.x.",
};
const TSAI = {
  source: "Tsai et al. (2021)", doi: "10.4142/jvs.2021.22.e60",
  bibliography: "Tsai et al. (2021). Echocardiographic parameters and indices in 23 healthy Maltese dogs. Tabela 3. DOI: 10.4142/jvs.2021.22.e60.",
};
const STEPIEN = {
  source: "Stepien et al. (2023)", doi: "10.1111/jvim.16691",
  bibliography: "Stepien et al. (2023). Echocardiographic values for normal conditioned and unconditioned North American whippets. Tabelas 1–3. DOI: 10.1111/jvim.16691.",
};
const VURUCU = {
  source: "Vurucu et al. (2021)", doi: "10.1111/vru.12997",
  bibliography: "Vurucu et al. (2021). An echocardiographic study of breed-specific reference ranges in healthy French Bulldogs. Tabela 4. DOI: 10.1111/vru.12997.",
};
const TDI_STUDY_BREEDS: Record<string, readonly string[]> = {
  [TSAI.doi]: ["maltes", "maltese"],
  [STEPIEN.doi]: ["whippet"],
  [VURUCU.doi]: ["buldogue frances", "bulldog frances", "french bulldog"],
};

function tissueBreedIssue(doi: string, breed: unknown): string | null {
  const accepted = TDI_STUDY_BREEDS[doi];
  if (!accepted) return null;
  const name = typeof breed === "string"
    ? breed.trim().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ")
    : "";
  if (!name) return "Informe a raça no cadastro do paciente para confirmar a população do estudo.";
  return accepted.includes(name) ? null : "Raça cadastrada fora da população adotada para este estudo.";
}
export const TSAI_TDI_METHOD = "canino_espectral_anel_lateral_maltes_tsai";
export const STEPIEN_TDI_METHOD = "canino_tdi_basal_lateral_whippet_stepien";
export const VURUCU_TDI_METHOD = "canino_pw_anel_septal_buldogue_frances_vurucu";
export const CANINE_FLOW_SCHOBER = "canino_nao_sedado_pw_apical_schober";
export const CANINE_FLOW_SCHOBER_ECG = "canino_nao_sedado_pw_apical_schober_ecg";
export const CANINE_FLOW_SCHOBER_CLICK = "canino_nao_sedado_pw_apical_schober_clique";
const SCHOBER_FLOW_METHODS = [CANINE_FLOW_SCHOBER, CANINE_FLOW_SCHOBER_ECG, CANINE_FLOW_SCHOBER_CLICK] as const;
const LEGACY_FLOW_METHODS = ["canino_nao_sedado_pw_apical", "canino_2a6_anos_nao_sedado_pw_apical_fim_fluxo"] as const;
export const CANINE_FLOW_METHODS = [...LEGACY_FLOW_METHODS, ...SCHOBER_FLOW_METHODS] as const;
export const CANINE_TDI_METHODS = [
  "canino_pw_anel_septal_choi", "canino_pw_basal_septal_wess", "canino_pw_basal_lateral_wess",
  TSAI_TDI_METHOD, STEPIEN_TDI_METHOD, VURUCU_TDI_METHOD,
] as const;

/** Never infer a protocol from the patient's measured value or a weight catalog.
 * The operator confirms the study population and acquisition for this exam. */
export function canineDiastolicReferences(
  measurements: Record<string, string>, species: string, context?: EchoReferencePopulationContext,
): Record<string, EchoDiastolicReference> {
  if (normalizeEchoSpecies(species) !== "Canina") return {};
  const values: Record<string, string> = {};
  for (const [key, value] of Object.entries(measurements)) {
    const canonical = canonicalFelineDiastolicKey(key);
    if (key === canonical || !Object.hasOwn(values, canonical)) values[canonical] = value;
  }
  const result: Record<string, EchoDiastolicReference> = {};
  for (const key of FELINE_DIASTOLIC_KEYS) {
    const value = Number(String(values[key] ?? "").replace(",", "."));
    if (!Number.isFinite(value) || value <= 0) continue;
    result[key] = { text: "—", source: "", doi: "", statistic: "", bibliography: "", kind: "unconfirmed",
      note: "Confirme técnica, população estudada e separação das ondas para consultar os valores publicados. A interpretação diastólica exige os demais achados do exame." };
  }
  const method = measurements.Diastolica_metodo;
  const flowConfirmed = CANINE_FLOW_METHODS.some((value) => method === value);
  const flowSeparate = measurements.Diastolica_ondas === "separadas";
  const tissueSeparate = measurements.TDI_ondas === "separadas";
  const descriptive = (key: string, text: string, study: typeof PEREIRA, population: string) => {
    if (!result[key]) return;
    result[key] = { ...study, text, statistic: "mean_sd", kind: "descriptive",
      note: `${population}. Média ± DP da população estudada; não é intervalo individual de normalidade. Interprete com os demais achados.` };
  };
  if (LEGACY_FLOW_METHODS.some((value) => method === value) && flowSeparate && result.Onda_E) {
    result.Onda_E = { ...CHOMPOOSAN, text: "IR95%: 0,51-1,10 m/s", statistic: "reference_interval_95", kind: "descriptive",
      note: "Intervalo de referência de 95% (percentis 2,5–97,5): 120 cães saudáveis de 19 raças, não sedados e sem fármacos cardioativos; Doppler pulsado apical de 4 câmaras, amostra nas pontas dos folhetos mitrais, ondas separadas. FC observada no PW: 55–171 bpm; não é um intervalo clínico de FC. Domínio etário dos controles não reconciliado; consulta do RI publicado sem limites aplicáveis e sem classificação automática. Não é média ± DP nem determina diagnóstico." };
  }
  if (method === "canino_2a6_anos_nao_sedado_pw_apical_fim_fluxo") {
    const population = "40 cães saudáveis, não sedados, 2–6 anos, 4,2–37,4 kg; Doppler pulsado apical nas pontas dos folhetos mitrais; idade e frequência cardíaca influenciam parte dos parâmetros";
    if (flowSeparate) {
      descriptive("Onda_A", "0,487 ± 0,062 m/s", PEREIRA, population);
      descriptive("E_A", "1,533 ± 0,198", PEREIRA, population);
      descriptive("TD", "88,7 ± 9,2 ms", PEREIRA, population);
    }
    descriptive("TRIV", "80 ± 9 ms", PEREIRA, `${population}; TRIV na vista apical de 5 câmaras, do fim do fluxo aórtico ao início do fluxo mitral`);
  }
  if (SCHOBER_FLOW_METHODS.some((value) => method === value)) {
    const age = parseEchoAgeMonths(context?.age);
    const group = age === null ? undefined : SCHOBER_AGE_GROUPS.find(({ fromMonths }) => age >= fromMonths);
    const issue = referencePopulationIssue(context, SCHOBER_POPULATION);
    const keys: Array<"Onda_E" | "Onda_A" | "E_A" | "TD" | "TRIV"> = [];
    if (flowSeparate) keys.push("Onda_E", "Onda_A", "E_A", "TD");
    if (method === CANINE_FLOW_SCHOBER_ECG) keys.push("TRIV");
    for (const key of keys) {
      if (!result[key]) continue;
      if (issue) {
        result[key].note = `${SCHOBER.source}: ${issue}`;
      } else if (group) {
        const technique = key === "TRIV" ? SCHOBER_TRIV_NOTE : "Doppler pulsado transmitral apical esquerdo de 4 câmaras, ondas separadas.";
        result[key] = {
          ...SCHOBER,
          text: `P10–P90: ${group[key]}`,
          kind: "descriptive",
          statistic: "percentile_10_90",
          note: `92 cães clinicamente saudáveis, não sedados, com ritmo sinusal ou arritmia sinusal, 3 meses a 19 anos e 2–43 kg. Grupo ${group.label} (n=${group.n}). ${technique} Faixa descritiva central de 80% da amostra, sem classificação automática. Idade, frequência cardíaca e peso influenciam parte das medidas.`,
        };
      }
    }
  }
  if (result.E_TRIV) {
    if (method === CANINE_FLOW_SCHOBER_CLICK && flowSeparate) {
      result.E_TRIV = { ...SCHOBER_CHF, text: "Consultar cortes por cardiopatia",
        kind: "descriptive", statistic: "disease_roc_cutoff", note: E_TRIV_ROC_NOTE };
    } else {
      result.E_TRIV.note = "Os estudos de E/TRIV publicaram cortes por cardiopatia. Para consultar Schober (2010), confirme ondas separadas e TRIV pelo clique de fechamento aórtico em traçado Doppler pulsado simultâneo.";
    }
  }
  const site = measurements.TDI_metodo;
  if (tissueSeparate && site === "canino_pw_anel_septal_choi") {
    const population = "45 cães saudáveis, não sedados, 1–9,6 anos, 1,3–14 kg; Doppler tecidual pulsado no anel mitral septal";
    descriptive("e_doppler", "0,0658 ± 0,0181 m/s", CHOI, population);
    descriptive("a_doppler", "0,0510 ± 0,0200 m/s", CHOI, population);
    descriptive("doppler_tecidual_relacao", "1,40 ± 0,40", CHOI, population);
    if (flowConfirmed && flowSeparate) descriptive("E_E_linha", "10,94 ± 3,27", CHOI, population);
  } else if (tissueSeparate && (site === "canino_pw_basal_septal_wess" || site === "canino_pw_basal_lateral_wess")) {
    const lateral = site === "canino_pw_basal_lateral_wess";
    const population = `71 cães saudáveis, não sedados, 1–14 anos, 3–55 kg; Doppler tecidual pulsado, amostra de 5 mm no segmento basal ${lateral ? "lateral" : "septal"} do VE, vista apical de 4 câmaras; não intercambiar com anel mitral ou Doppler colorido`;
    descriptive("e_doppler", lateral ? "0,1041 ± 0,0294 m/s" : "0,0741 ± 0,0146 m/s", WESS, population);
    descriptive("a_doppler", lateral ? "0,0906 ± 0,0247 m/s" : "0,0716 ± 0,0208 m/s", WESS, population);
  } else if (tissueSeparate && site === TSAI_TDI_METHOD) {
    const population = "23 cães Maltês saudáveis, 7–67 meses, 1,5–5,1 kg; Doppler tecidual espectral no anel mitral lateral, vista apical esquerda de 4 câmaras; raça e técnica confirmadas na seleção";
    descriptive("e_doppler", "0,0804 ± 0,0122 m/s", TSAI, population);
    descriptive("a_doppler", "0,0583 ± 0,0103 m/s", TSAI, population);
    descriptive("doppler_tecidual_relacao", "1,40 ± 0,19", TSAI, population);
    if (flowConfirmed && flowSeparate) descriptive("E_E_linha", "9,13 ± 1,86", TSAI, population);
  } else if (tissueSeparate && site === STEPIEN_TDI_METHOD) {
    const population = "100 Whippets norte-americanos saudáveis, 0,4–9 anos, 9,8–22,2 kg; 99 medições de cada onda em vista apical esquerda de 3 câmaras, segmento basal do VE junto ao anel mitral lateral. A tabela não especifica se o TDI foi pulsado ou colorido";
    if (result.e_doppler) result.e_doppler = { ...STEPIEN, text: "IR95%: 0,07–0,29 m/s",
      statistic: "reference_interval_95", kind: "descriptive",
      note: `${population}. Consulta do IR95% publicado para essa população, sem classificação automática.` };
    if (result.a_doppler) result.a_doppler = { ...STEPIEN, text: "Mediana: 0,09 m/s",
      statistic: "median", kind: "descriptive",
      note: `${population}. O IR95% de a' foi publicado sem intervalo de confiança dos limites. A mediana descreve a amostra.` };
  } else if (tissueSeparate && site === VURUCU_TDI_METHOD) {
    const note = "42 Buldogues Franceses saudáveis, 1–10 anos; Doppler tecidual pulsado no anel mitral septal em vista apical esquerda de 4 câmaras. Raça e técnica confirmadas na seleção. Consulta do IR95% publicado para essa população, sem classificação automática.";
    for (const [key, text] of Object.entries({
      e_doppler: "IR95%: 0,06–0,10 m/s",
      a_doppler: "IR95%: 0,03–0,09 m/s",
      doppler_tecidual_relacao: "IR95%: 0,78–1,84",
    })) {
      if (result[key]) result[key] = { ...VURUCU, text, statistic: "reference_interval_95", kind: "descriptive", note };
    }
  }
  const fusion = (keys: string[], text: string, note: string) => {
    for (const key of keys) result[key] = { text, note, source: "", doi: "", statistic: "", bibliography: "", kind: "uninterpretable" };
  };
  const domains: Record<string, EchoReferencePopulation> = {
    [PEREIRA.doi]: { minAgeMonths: 24, maxAgeMonths: 72, minWeightKg: 4.2, maxWeightKg: 37.4 },
    [CHOI.doi]: { minAgeMonths: 12, maxAgeMonths: 115.2, minWeightKg: 1.3, maxWeightKg: 14 },
    [WESS.doi]: { minAgeMonths: 12, maxAgeMonths: 168, minWeightKg: 3, maxWeightKg: 55 },
    [TSAI.doi]: { minAgeMonths: 7, maxAgeMonths: 67, minWeightKg: 1.5, maxWeightKg: 5.1 },
    [STEPIEN.doi]: { minAgeMonths: 4.8, maxAgeMonths: 108, minWeightKg: 9.8, maxWeightKg: 22.2 },
    [VURUCU.doi]: { minAgeMonths: 12, maxAgeMonths: 120 },
  };
  for (const [key, reference] of Object.entries(result)) {
    const domain = domains[reference.doi];
    const issue = (domain ? referencePopulationIssue(context, domain) : null) ?? tissueBreedIssue(reference.doi, context?.breed);
    if (issue) result[key] = { text: "—", source: "", doi: "", statistic: "", bibliography: "",
      kind: "unconfirmed", note: `${reference.source}: ${issue}` };
  }
  if (measurements.Diastolica_ondas === "fundidas") fusion(
    ["Onda_E", "Onda_A", "E_A", "TD", "E_E_linha", "E_TRIV"], "Ondas E/A fundidas",
    "Ondas E e A não são separadamente mensuráveis; estes valores e relações não permitem comparação diastólica independente. Valores registrados preservados.");
  if (measurements.TDI_ondas === "fundidas") fusion(
    ["e_doppler", "a_doppler", "doppler_tecidual_relacao", "E_E_linha"], "Ondas e'/a' fundidas",
    "Ondas e' e a' não são separadamente mensuráveis; não interpretar suas velocidades ou relações isoladamente. Valores registrados preservados.");
  return result;
}
