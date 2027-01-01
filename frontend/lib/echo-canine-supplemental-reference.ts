import type { EchoDiastolicReference } from "./echo-diastolic-reference-types";
import { normalizeEchoSpecies } from "./echo-species";
import { referencePopulationIssue, type EchoReferencePopulationContext } from "./echo-reference-population";

export const CANINE_SUPPLEMENTAL_KEYS = ["DIVEd_normalizado", "Vmax_pulmonar", "Vmax_aorta"] as const;
export const CANINE_PULMONARY_FLOW_METHOD = "petrus2010_pw_esquerda_cranial";
export const PUG_AORTA_METHOD = "pug_aorta_sueco_nao_sedado";
export const PUG_TEICHHOLZ_METHOD = "pug_teichholz_modo_m_papilares";
export const CANINE_LA_DIAMETER_METHOD = "canino_2d_eixo_curto_treibert";
export const CANINE_TEICHHOLZ_METHOD = "canino_teichholz_modo_m_serres";
const TREIBERT = {
  source: "Treibert et al. (2024)", doi: "10.1016/j.jvc.2024.02.005",
  bibliography: "Treibert et al. (2024). Reference intervals for various measurements of canine left atrial size and function. Tabelas 1 e 2, LADsax-max. DOI: 10.1016/j.jvc.2024.02.005.",
};
const HANSSON = {
  source: "Hansson et al. (2002)", doi: "10.1111/j.1740-8261.2002.tb01051.x",
  bibliography: "Hansson et al. (2002). Left atrial to aortic root indices using two-dimensional and M-mode echocardiography in Cavalier King Charles spaniels with and without left atrial enlargement. DOI: 10.1111/j.1740-8261.2002.tb01051.x.",
};
const WIEGEL = {
  source: "Wiegel et al. (2022)", doi: "10.1186/s12917-022-03348-8",
  bibliography: "Wiegel et al. (2022). Reference ranges for standard-echocardiography in pugs. Tabelas 2 e 4 e suplemento 1. DOI: 10.1186/s12917-022-03348-8.",
};
const ROMITO = {
  source: "Romito et al. (2023)", doi: "10.5455/OVJ.2023.v13.i8.2",
  bibliography: "Romito et al. (2023). Echocardiographic values in healthy Pugs: Effect of body weight, age, and sex. Tabelas 1 e 2. DOI: 10.5455/OVJ.2023.v13.i8.2.",
};
const ROMITO_VOLUMES = { VDF: "12,5–31,9 mL (Pug · consulta)", VSF: "2,8–14,9 mL (Pug · consulta)" };
const ROMITO_NOTE = "Intervalo publicado em 86 Pugs aparentemente saudáveis, não sedados, de 1–16 anos e 3–13 kg. Teichholz em modo M guiado por 2D, eixo curto paraesternal direito ao nível dos músculos papilares. O VSF variou com a idade na coorte. Valores para consulta, sem classificação automática.";
const WIEGEL_NOTE = "IP95% em 51 Pugs não sedados, de 2–10,5 anos e 6–12,4 kg, sem cardiopatia identificada. A coorte incluiu Pugs com síndrome obstrutiva das vias respiratórias dos braquicefálicos. Raiz aórtica em 2D pelo método sueco, eixo curto paraesternal direito, no primeiro quadro com a valva aórtica fechada.";
const SERRES = {
  source: "Serres et al. (2008)", doi: "10.1111/j.1939-1676.2008.0097.x",
  bibliography: "Serres et al. (2008). Comparison of 3 ultrasound methods for quantifying left ventricular systolic function. Tabelas 2 e 3, controles saudáveis. DOI: 10.1111/j.1939-1676.2008.0097.x.",
};
const SERRES_VOLUMES = { VDF: "80,4 ± 18,6 mL/m² (VDF indexado)", VSF: "23,4 ± 7,3 mL/m² (VSF indexado)" };
const SERRES_NOTE = "Média ± DP dos volumes indexados à superfície corporal em 24 cães saudáveis acordados, 2–10 anos e 2–14 kg. Teichholz a partir de modo M guiado por 2D, eixo curto paraesternal direito. Os dados em mL/m² são para consulta; os volumes registrados estão em mL.";
const TREIBERT_NOTE = "IP95% para diâmetro máximo do AE em 2D, eixo curto paraesternal direito na base cardíaca, no primeiro quadro após o fechamento aórtico. Estudo com cães saudáveis não sedados, 1–14,1 anos e 1,7–64,5 kg, escore corporal 4–6/9 (n=201). Limites estimados por 10 × (0,76 a 1,15) × peso[kg]^0,35 e arredondados ao milímetro, como na tabela por peso.";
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

export function isPugBreed(breed: unknown): boolean {
  return typeof breed === "string" && breed.trim().toLowerCase() === "pug";
}

/** Inputs are report-prepared measurements: lengths already normalized to mm
 * and ambiguous lengths excluded. Origin-unit flags must not reconvert DIVEd.
 * Never derive or overwrite a stored measurement here. */
export function canineSupplementalReferences(
  measurements: Record<string, string>, species: string,
  context: EchoReferencePopulationContext & { breed?: unknown } = {},
): Record<string, EchoDiastolicReference> {
  if (normalizeEchoSpecies(species) !== "Canina") return {};
  const result: Record<string, EchoDiastolicReference> = {};
  const pug = isPugBreed(context.breed);
  const aorta = (decimal(measurements.Aorta) ?? 0) > 0;
  const cavalier = typeof context.breed === "string" && context.breed.trim().toLowerCase() === "cavalier king charles spaniel";
  if (aorta && pug) {
    const issue = referencePopulationIssue(context, { minAgeMonths: 24, maxAgeMonths: 126, minWeightKg: 6, maxWeightKg: 12.4 });
    if (measurements.Aorta_metodo !== PUG_AORTA_METHOD) {
      result.Aorta = unavailable("Confirme a aquisição da raiz aórtica pelo método sueco em Pug não sedado para aplicar o intervalo de Wiegel.");
    } else {
      result.Aorta = issue ? unavailable(issue) : {
        ...WIEGEL, text: "IP95%: 11–19,2 mm (Pug)", statistic: "prediction_interval_95",
        kind: "reference_interval", min: 11, max: 19.2, note: WIEGEL_NOTE,
      };
    }
  } else if (aorta && cavalier && measurements.AE_Ao_metodo === "2d_eixo_curto_diastole_inicial_sueco") {
    const issue = referencePopulationIssue(context, { minAgeMonths: 18, maxAgeMonths: 138, minWeightKg: 5.5, maxWeightKg: 11.9 });
    result.Aorta = issue ? unavailable(issue) : {
      ...HANSSON, text: "18,4 ± 2,5 mm (Cavalier King Charles Spaniel)", statistic: "mean_sd", kind: "descriptive",
      note: "Consulta à coorte de 56 Cavalier King Charles Spaniels saudáveis, não sedados, 1,5–11,5 anos e 5,5–11,9 kg. Raiz aórtica em 2D pelo método sueco, eixo curto paraesternal direito, no início da diástole. Média ± DP específica da raça (Tabela 3).",
    };
  }
  if ((decimal(measurements.Atrio_esquerdo) ?? 0) > 0) {
    const weight = decimal(context.weightKg);
    const issue = referencePopulationIssue(context, { minAgeMonths: 12, maxAgeMonths: 169.2, minWeightKg: 1.7, maxWeightKg: 64.5 });
    if (measurements.AE_diametro_metodo !== CANINE_LA_DIAMETER_METHOD) {
      result.Atrio_esquerdo = unavailable("Confirme a aquisição do diâmetro máximo do AE em eixo curto para usar o intervalo de Treibert.");
    } else if (issue || weight === null) {
      result.Atrio_esquerdo = unavailable(issue ?? "Informe peso em formato decimal para calcular o intervalo.");
    } else {
      const scale = 10 * weight ** 0.35;
      const min = Math.round(0.76 * scale);
      const max = Math.round(1.15 * scale);
      result.Atrio_esquerdo = { ...TREIBERT, text: `IP95%: ${min}–${max} mm`,
        statistic: "prediction_interval_95", kind: "reference_interval", min, max, note: TREIBERT_NOTE };
    }
  }
  for (const key of ["VDF", "VSF"] as const) {
    if ((decimal(measurements[key]) ?? 0) <= 0) continue;
    if (measurements.VE_tecnica_relatorio !== "2d" && measurements.VE_volumes_metodo === PUG_TEICHHOLZ_METHOD && pug) {
      const issue = referencePopulationIssue(context, { minAgeMonths: 12, maxAgeMonths: 192, minWeightKg: 3, maxWeightKg: 13 });
      result[key] = issue ? unavailable(issue) : {
        ...ROMITO, text: ROMITO_VOLUMES[key], statistic: "reference_interval_95", kind: "descriptive", note: ROMITO_NOTE,
      };
      continue;
    }
    const issue = referencePopulationIssue(context, { minAgeMonths: 24, maxAgeMonths: 120, minWeightKg: 2, maxWeightKg: 14 });
    if (measurements.VE_tecnica_relatorio === "2d" || measurements.VE_volumes_metodo !== CANINE_TEICHHOLZ_METHOD) {
      result[key] = unavailable("Confirme Teichholz em modo M para consultar os valores indexados de Serres.");
    } else {
      result[key] = issue ? unavailable(issue) : { ...SERRES, text: SERRES_VOLUMES[key], statistic: "mean_sd", kind: "descriptive", note: SERRES_NOTE };
    }
  }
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
