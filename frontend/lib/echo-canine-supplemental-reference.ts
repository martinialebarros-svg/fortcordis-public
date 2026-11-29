import type { EchoDiastolicReference } from "./echo-diastolic-reference-types";
import { normalizeEchoSpecies } from "./echo-species";
import { referencePopulationIssue, type EchoReferencePopulationContext } from "./echo-reference-population";

export const CANINE_SUPPLEMENTAL_KEYS = ["DIVEd_normalizado", "Vmax_pulmonar", "Vmax_aorta"] as const;
export const CANINE_PULMONARY_FLOW_METHOD = "petrus2010_pw_esquerda_cranial";
const CORNELL = {
  source: "Cornell et al. (2004)", doi: "10.1111/j.1939-1676.2004.tb02551.x",
  bibliography: "Cornell et al. (2004). Allometric Scaling of M-Mode Cardiac Measurements in Normal Adult Dogs. Tabela 3. DOI: 10.1111/j.1939-1676.2004.tb02551.x.",
};
const PETRUS = {
  source: "Petrus et al. (2010)", doi: "10.1590/S0100-736X2010000700013",
  bibliography: "Petrus et al. (2010). Avaliação dos fluxos das valvas aórtica e pulmonar com ecocardiografia Doppler pulsátil em cães clinicamente sadios. Quadro 2: fluxo pulmonar. DOI: 10.1590/S0100-736X2010000700013.",
};
const CORNELL_NOTE = "Intervalo de predição de 95% para DIVEd[cm]/peso[kg]^0,294; 494 cães adultos, 2,2–95 kg, incluindo 60 sedados. O corte de 12 meses é uma política conservadora do sistema; extremos etários não publicados. Exige modo M e índice compatível com a fórmula. Não é um limiar diagnóstico.";
const PETRUS_NOTE = "30 cães saudáveis, não sedados, 2–7 anos, 4,4–33,3 kg; PW paraesternal esquerda cranial na via de saída do VD, amostra dentro da artéria pulmonar próxima às cúspides; média de 3–5 ciclos, correção angular quando necessária. Média ± DP; não é intervalo individual de normalidade nem permite classificação automática.";
const AORTIC_ISSUE = "Sem comparador aórtico adotado: Petrus (2010) apresenta valores inconsistentes entre resumo e Quadro 2. Não aplicar automaticamente uma das versões nem usar o fluxo pulmonar como substituto.";

function decimal(value: unknown): number | null {
  if (typeof value !== "number" && typeof value !== "string") return null;
  const text = String(value).trim();
  if (!/^(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(text)) return null;
  const number = Number(text.replace(",", "."));
  return Number.isFinite(number) && number >= 0 ? number : null;
}

function unavailable(note: string): EchoDiastolicReference {
  return { text: "—", source: "", doi: "", statistic: "", bibliography: "", kind: "unconfirmed", note };
}

/** Inputs are report-prepared measurements: lengths already normalized to mm
 * and ambiguous lengths excluded. Origin-unit flags must not reconvert DIVEd.
 * Never derive or overwrite a stored measurement here. */
export function canineSupplementalReferences(
  measurements: Record<string, string>, species: string,
  context: EchoReferencePopulationContext = {},
): Record<string, EchoDiastolicReference> {
  if (normalizeEchoSpecies(species) !== "Canina") return {};
  const result: Record<string, EchoDiastolicReference> = {};
  for (const key of CANINE_SUPPLEMENTAL_KEYS) {
    const measured = decimal(measurements[key]);
    if (measured === null) continue;
    if (key === "Vmax_aorta") {
      result[key] = unavailable(AORTIC_ISSUE);
      continue;
    }
    const normalized = key === "DIVEd_normalizado";
    const weight = decimal(context.weightKg);
    let issue = referencePopulationIssue(context, normalized
      ? { minAgeMonths: 12, minWeightKg: 2.2, maxWeightKg: 95 }
      : { minAgeMonths: 24, maxAgeMonths: 84, minWeightKg: 4.4, maxWeightKg: 33.3 });
    if (!issue && (weight === null || weight <= 0)) issue = "Informe peso positivo e finito em formato decimal para confirmar a população do estudo.";
    if (normalized) {
      if (!issue && measurements.VE_tecnica_relatorio !== "modo_m") issue = "Confirme a aquisição por modo M; a referência de Cornell não se aplica ao DIVEd em 2D.";
      const diameter = decimal(measurements.DIVEd);
      if (!issue && (diameter === null || diameter <= 0 || measured <= 0)) issue = "Confirme DIVEd positivo, com unidade resolvida em mm, e o índice normalizado.";
      if (!issue && diameter !== null && weight !== null) {
        const calculated = diameter / 10 / weight ** 0.294;
        // Report presentation rounds to two decimals. Larger discrepancies
        // represent a different formula, stale weight or incompatible units.
        if (!Number.isFinite(calculated) || Math.abs(measured - calculated) > 0.005000001) {
          issue = "Índice registrado incompatível com DIVEd[cm]/peso[kg]^0,294; confira medida, unidade, peso e fórmula antes da comparação.";
        }
      }
      result[key] = issue ? unavailable(issue) : { ...CORNELL, text: "IP95%: 1,27–1,85", statistic: "prediction_interval_95", kind: "reference_interval", min: 1.27, max: 1.85, note: CORNELL_NOTE };
    } else {
      if (!issue && measurements.Pulmonar_fluxo_metodo !== CANINE_PULMONARY_FLOW_METHOD) issue = "Confirme cão não sedado e PW paraesternal esquerda cranial, amostra intrapulmonar próxima às cúspides; outras janelas e Doppler contínuo não são intercambiáveis.";
      result[key] = issue ? unavailable(issue) : { ...PETRUS, text: "0,95 ± 0,18 m/s", statistic: "mean_sd", kind: "descriptive", note: PETRUS_NOTE };
    }
  }
  return result;
}
