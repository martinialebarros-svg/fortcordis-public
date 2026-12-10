import type { FelinePediatricReference, FelinePediatricRange, ReferenciaEco } from "@/app/laudos/types/referencia-eco";
import { lowWeightAgeContext } from "./echo-low-weight-reference";
import { isFelineEchoSpecies } from "./echo-species";
import { felineAgeRangeMayIncludeJuvenile } from "./echo-feline-pediatric-age";

export const FELINE_PEDIATRIC_PROTOCOL = "gunther_harrington_2021_sem_sedacao";
export const FELINE_PEDIATRIC_SOURCE = "Gunther-Harrington et al. (2021); Tabela suplementar 1";
export const FELINE_PEDIATRIC_DOI = "10.1177/1098612X20946461";
export const FELINE_PEDIATRIC_NOTE = "Intervalos publicados da coorte pediátrica, não ajustados ao peso; consulta descritiva, sem classificação automática. Interpretar com a técnica, a morfologia e os demais achados.";
const POPULATION = "88 gatos domésticos de pelo curto saudáveis, de 6 a 16 semanas, sem sedação; peso mediano de 1,3 kg (intervalo interquartil 0,98–1,5 kg). O estudo não informa extremos de peso para definir um domínio individual.";

type Method = "modo_m" | "2d" | "ae_ao" | "doppler" | "lad";
// Supplementary Table 1: reference-interval columns, NOT observed min/max or
// confidence limits. Source lengths in cm converted to mm; no allometric fit.
const COHORT_RANGES: Record<string, readonly [number, number, string, Method]> = {
  DIVEd: [8.6, 15.3, "mm", "modo_m"], DIVES: [2.8, 8.4, "mm", "modo_m"],
  SIVd: [2.1, 4.5, "mm", "modo_m"], SIVs: [3.7, 7.2, "mm", "modo_m"],
  PLVEd: [2, 4.5, "mm", "modo_m"], PLVES: [3.8, 7.4, "mm", "modo_m"],
  DeltaD_FS: [36.6, 68.6, "%", "modo_m"],
  DIVEd_2D: [8.3, 14, "mm", "2d"], DIVES_2D: [3.4, 8.8, "mm", "2d"],
  SIVd_2D: [2.3, 4.4, "mm", "2d"], SIVs_2D: [3.3, 7.1, "mm", "2d"],
  PLVEd_2D: [2, 4.5, "mm", "2d"], PLVES_2D: [3.4, 6.5, "mm", "2d"],
  Aorta: [4.7, 7.8, "mm", "ae_ao"], Atrio_esquerdo: [6.3, 10.6, "mm", "ae_ao"],
  AE_Ao: [1.12, 1.63, "", "ae_ao"],
  AE_diametro_max: [6.5, 11.4, "mm", "lad"],
  Vmax_aorta: [0.72, 1.39, "m/s", "doppler"], Vmax_pulmonar: [0.53, 1.35, "m/s", "doppler"],
};

// Approximation for 4–11-month cats: no juvenile reference interval exists.
// Häggström et al. 2016, corrected Table 3 (PMC5032876), adult purebred cats,
// 95% prediction limits in mm. Approved by the clinician on 10/12/2026 as a
// neutral, explicitly approximate lookup. Mirrors the backend module.
export const FELINE_APPROX_KIND = "adult_weight_approximation" as const;
export const FELINE_APPROX_SOURCE = "Häggström et al. 2016; Tabela 3 corrigida; gatos adultos de raça pura";
export const FELINE_APPROX_DOI = "10.1111/jvim.14569";
export const FELINE_APPROX_NOTE = "Gato em crescimento (após 16 semanas e antes de 12 meses): faixas de gatos adultos de raça pura por peso (Häggström et al. 2016, 2–3,5 kg), usadas apenas como aproximação. Não há intervalo publicado para esta idade; sem classificação automática. Interpretar com peso, técnica, morfologia e demais achados.";
const APPROX_POPULATION = "Gatos adultos de raça pura com ecocardiograma normal (Häggström et al. 2016). Não há intervalo de referência publicado para gatos de 4 a 11 meses.";
type ApproxRow = Record<string, readonly [number, number]>;
const APPROX_NODES: ReadonlyArray<readonly [number, ApproxRow]> = [
  [2, { DIVEd: [10.2, 16], DIVES: [4.6, 10.5], SIVd: [2.5, 4.3], SIVs: [3.7, 7.2], PLVEd: [2.4, 4.1], PLVES: [3.9, 7.1],
    DeltaD_FS: [28, 62], Atrio_esquerdo: [6.3, 11.2], Aorta: [6, 9.5], AE_Ao: [0.85, 1.4] }],
  [2.5, { DIVEd: [10.9, 17], DIVES: [4.8, 11.2], SIVd: [2.6, 4.5], SIVs: [3.9, 7.6], PLVEd: [2.5, 4.4], PLVES: [4.1, 7.5],
    DeltaD_FS: [28, 62], Atrio_esquerdo: [6.8, 12], Aorta: [6.3, 10.1], AE_Ao: [0.86, 1.41] }],
  [3, { DIVEd: [11.4, 17.8], DIVES: [5.1, 11.7], SIVd: [2.7, 4.7], SIVs: [4.1, 7.9], PLVEd: [2.6, 4.5], PLVES: [4.3, 7.9],
    DeltaD_FS: [28, 62], Atrio_esquerdo: [7.2, 12.7], Aorta: [6.7, 10.7], AE_Ao: [0.86, 1.42] }],
  [3.5, { DIVEd: [11.9, 18.5], DIVES: [5.3, 12.2], SIVd: [2.8, 4.9], SIVs: [4.2, 8.2], PLVEd: [2.7, 4.7], PLVES: [4.5, 8.2],
    DeltaD_FS: [28, 62], Atrio_esquerdo: [7.6, 13.4], Aorta: [7, 11.1], AE_Ao: [0.87, 1.42] }],
];
const APPROX_UNITS: Record<string, string> = { DeltaD_FS: "%", AE_Ao: "" };
const APPROX_ATRIAL = new Set(["Atrio_esquerdo", "Aorta", "AE_Ao"]);

export function isFelineJuvenileApproximationAge(weeks: number | null): boolean {
  return weeks !== null && Number.isFinite(weeks) && weeks > 16 && weeks * 7 < 365.25;
}

function approxBounds(weight: number, key: string): [number, number] {
  const lowerNode = APPROX_NODES.filter(([node]) => node <= weight).at(-1)!;
  const upperNode = APPROX_NODES.find(([node]) => node >= weight)!;
  const factor = lowerNode[0] === upperNode[0] ? 0 : (weight - lowerNode[0]) / (upperNode[0] - lowerNode[0]);
  const round = (value: number) => Math.floor(value * 100 + 0.5) / 100;
  const [lowA, highA] = lowerNode[1][key];
  const [lowB, highB] = upperNode[1][key];
  return [round(lowA + factor * (lowB - lowA)), round(highA + factor * (highB - highA))];
}

function felineJuvenileApproximation(weeks: number, weight: unknown, measurements: Record<string, string>): FelinePediatricReference {
  const kg = typeof weight === "boolean" ? NaN : Number(String(weight ?? "").replace(",", "."));
  const globalReason = !(Number.isFinite(kg) && kg > 0) ? "Informe um peso positivo e válido para a aproximação por peso."
    : kg < 2 || kg > 3.5 ? "Peso fora de 2 a 3,5 kg: sem aproximação aprovada para gato em crescimento." : "";
  const ranges: Record<string, FelinePediatricRange> = {};
  for (const key of Object.keys(APPROX_NODES[0][1])) {
    const unit = APPROX_UNITS[key] ?? "mm";
    let status: FelinePediatricRange["status"] = globalReason ? "unavailable" : "descriptive";
    let reason = globalReason;
    if (!reason && !APPROX_ATRIAL.has(key) && measurements.VE_tecnica_relatorio !== "modo_m") {
      status = "requires_method";
      reason = "Confirme modo M em eixo curto; a tabela de adultos é de modo M.";
    } else if (!reason && APPROX_ATRIAL.has(key) && measurements.AE_Ao_metodo !== "2d_eixo_curto_diastole_inicial") {
      status = "requires_method";
      reason = "Confirme AE/Ao 2D em eixo curto na diástole inicial.";
    }
    const available = status === "descriptive";
    const [lower, upper] = available ? approxBounds(kg, key) : [null, null];
    ranges[key] = { status, lower, upper, unit,
      text: available ? `${format(lower!)}–${format(upper!)}${unit ? ` ${unit}` : ""} (aproximação por adultos)` : "—",
      reason: reason || "Faixa de adultos por peso usada como aproximação para gato em crescimento; sem classificação automática.",
      source: FELINE_APPROX_SOURCE, doi: FELINE_APPROX_DOI, statistic: "approximate_adult_prediction_interval" };
  }
  return { kind: FELINE_APPROX_KIND, source: FELINE_APPROX_SOURCE, doi: FELINE_APPROX_DOI, population: APPROX_POPULATION,
    patient_age_weeks: weeks, min_age_weeks: 16, max_age_weeks: 52, min_weight_kg: 2, max_weight_kg: 3.5,
    reason: globalReason || FELINE_APPROX_NOTE, ranges };
}

const GENERIC_PREFIXES = ["lvid_d", "lvid_s", "ivs_d", "ivs_s", "lvpw_d", "lvpw_s", "fs", "ef",
  "tapse", "mapse", "ao", "la", "la_ao", "ap", "ap_ao", "vmax_ao", "vmax_pulm", "mv_e", "mv_a", "mv_ea",
  "mv_dt", "ivrt", "tdi_e", "tdi_a", "e_e_linha", "edv", "esv", "sv"];

const ALIASES: Record<string, string> = {
  LVIDd: "DIVEd", LVIDs: "DIVES", IVSd: "SIVd", IVSs: "SIVs", LVPWd: "PLVEd", LVPWs: "PLVES",
  Ao: "Aorta", LA: "Atrio_esquerdo", LA_Ao: "AE_Ao", Vmax_Ao: "Vmax_aorta", Vmax_Pulm: "Vmax_pulmonar",
};
export function canonicalPediatricMeasurement(key: string): string { return ALIASES[key] ?? key; }

/** Only explicit, fully parsed quantities establish eligibility. Approximate
 * year-only ranges and words such as "filhote" never become a precise age. */
export function felinePediatricAgeWeeks(age: unknown): number | null {
  const text = String(age ?? "").trim().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/\s*\(estimada\)$/, "");
  const tokens = [...text.matchAll(/(\d+(?:[.,]\d+)?)\s*(anos?|years?|a|y|mes(?:es)?|months?|m|dias?|days?|d|semanas?|weeks?|w)\b/g)];
  if (!tokens.length) return null;
  const units = tokens.map((token) => /^(?:a|y)/.test(token[2]) ? "years" : /^m/.test(token[2]) ? "months" : /^(?:s|w)/.test(token[2]) ? "weeks" : "days");
  if (new Set(units).size !== units.length) return null;
  let remaining = text;
  for (const token of tokens.toReversed()) remaining = remaining.slice(0, token.index) + " " + remaining.slice(token.index! + token[0].length);
  if (remaining.replace(/[\s,;+]|\be\b|\band\b/g, "")) return null;
  const days = tokens.reduce((sum, token) => {
    const unit = token[2];
    return sum + Number(token[1].replace(",", ".")) * (/^(?:a|y)/.test(unit) ? 365.25 : /^m/.test(unit) ? 30.4375 : /^(?:s|w)/.test(unit) ? 7 : 1);
  }, 0);
  return Number.isFinite(days) && days >= 0 ? days / 7 : null;
}

export function isFelinePediatricContext(species: string | null | undefined, age: unknown): boolean {
  return isFelineEchoSpecies(species)
    && (lowWeightAgeContext(age) === "juvenile" || felineAgeRangeMayIncludeJuvenile(age));
}

function positive(value: unknown): boolean {
  const number = Number(String(value ?? "").replace(",", "."));
  return Number.isFinite(number) && number > 0;
}
const format = (value: number) => value.toFixed(2).replace(".", ",");

export function felinePediatricReference(species: string | null | undefined, weight: unknown, age: unknown,
  measurements: Record<string, string> = {}): FelinePediatricReference | undefined {
  if (!isFelinePediatricContext(species, age)) return undefined;
  const weeks = felinePediatricAgeWeeks(age);
  if (isFelineJuvenileApproximationAge(weeks)) return felineJuvenileApproximation(weeks!, weight, measurements);
  const ageReason = weeks === null ? "Informe idade precisa em dias, semanas ou meses; não é possível confirmar a população de 6–16 semanas."
    : weeks < 6 || weeks > 16 ? "Idade fora da coorte estudada de 6–16 semanas; não extrapolar estes intervalos." : "";
  const ranges: Record<string, FelinePediatricRange> = {};
  for (const [key, [lower, upper, unit, method]] of Object.entries(COHORT_RANGES)) {
    let status: FelinePediatricRange["status"] = "descriptive";
    let reason = FELINE_PEDIATRIC_NOTE;
    if (ageReason || !positive(weight)) {
      status = "unavailable";
      reason = ageReason || "Informe peso positivo e finito para contextualizar a coorte; não há domínio mínimo/máximo de peso publicado.";
    } else if (measurements.Pediatria_protocolo !== FELINE_PEDIATRIC_PROTOCOL) {
      status = "requires_method";
      reason = "Confirme ausência de sedação e o protocolo de aquisição de Gunther-Harrington et al. (2021).";
    } else if (method === "modo_m" && measurements.VE_tecnica_relatorio !== "modo_m") {
      status = "requires_method";
      reason = "Selecione modo M: eixo curto paraesternal direito no nível das cordoalhas, conforme o protocolo publicado.";
    } else if (method === "2d" && (measurements.VE_tecnica_relatorio !== "2d" || measurements.VE_vista_2D !== "eixo_longo")) {
      status = "requires_method";
      reason = "Selecione técnica 2D e vista de eixo longo paraesternal direito; limites do modo M não são intercambiáveis.";
    } else if (method === "ae_ao" && measurements.AE_Ao_metodo !== "2d_eixo_curto_diastole_inicial") {
      status = "requires_method";
      reason = "Confirme AE/Ao em 2D, eixo curto paraesternal direito, início da diástole, para estas dimensões.";
    } else if (method === "lad" && measurements.AE_diametro_metodo !== "2d_eixo_longo_fim_sistole") {
      status = "requires_method";
      reason = "Confirme diâmetro máximo do AE em 2D, eixo longo paraesternal direito de 4 câmaras, fim da sístole antes da abertura mitral.";
    }
    const available = status === "descriptive";
    ranges[key] = { status, lower: available ? lower : null, upper: available ? upper : null, unit,
      text: available ? `${format(lower)}–${format(upper)}${unit ? ` ${unit}` : ""} (coorte pediátrica)` : "—",
      reason, source: FELINE_PEDIATRIC_SOURCE, doi: FELINE_PEDIATRIC_DOI, statistic: "published_cohort_reference_interval" };
  }
  return { source: FELINE_PEDIATRIC_SOURCE, doi: FELINE_PEDIATRIC_DOI, population: POPULATION,
    patient_age_weeks: weeks, min_age_weeks: 6, max_age_weeks: 16, reason: ageReason || FELINE_PEDIATRIC_NOTE, ranges };
}

/** Juvenile age supersedes every adult catalog path. Cohort numbers never enter
 * generic min/max fields (nor their candidate metadata), so old consumers cannot
 * classify a kitten automatically or treat the cohort as weight-adjusted. */
export function applyFelinePediatricReference(reference: ReferenciaEco, measurements: Record<string, string>, weight: unknown, age: unknown): ReferenciaEco {
  const result = { ...reference } as ReferenciaEco & Record<string, unknown>;
  const pediatric = felinePediatricReference(reference.especie, weight, age, measurements);
  delete result.pediatric_reference;
  if (!pediatric) return result;
  result.pediatric_reference = pediatric;
  result.catalog_ranges = { ...reference.catalog_ranges };
  result.range_metadata = { ...reference.range_metadata };
  for (const prefix of GENERIC_PREFIXES) {
    if (!Object.hasOwn(result.catalog_ranges, prefix)) {
      result.catalog_ranges[prefix] = { min: reference[`${prefix}_min` as keyof ReferenciaEco] as number | null | undefined,
        max: reference[`${prefix}_max` as keyof ReferenciaEco] as number | null | undefined };
    }
    result[`${prefix}_min`] = null;
    result[`${prefix}_max`] = null;
    result.range_metadata[prefix] = { status: "unavailable", candidate_min: null, candidate_max: null,
      reason: "Paciente felino em crescimento: faixas do catálogo adulto não aplicadas. Consulte a referência pediátrica compatível com idade e técnica." };
  }
  delete result.fs_source;
  delete result.la_ao_source;
  delete result.tapse_source;
  delete result.reference_origin;
  return result;
}
