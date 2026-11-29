import type { EchoDiastolicReference } from "./echo-diastolic-reference-types";
import { referencePopulationIssue, type EchoReferencePopulationContext } from "./echo-reference-population";
import { isFelineEchoSpecies } from "./echo-species";
import { isFelinePediatricContext } from "./echo-feline-pediatric-reference";

export const FELINE_SUPPLEMENTAL_KEYS = ["TAPSE", "MAPSE", "Fracao_encurtamento_AE", "AE_diametro_max"] as const;
const SPALLA = {
  source: "Spalla et al. (2017)", doi: "10.1111/jvim.14697",
  bibliography: "Spalla et al. (2017). Mitral Annular Plane Systolic Excursion and Tricuspid Annular Plane Systolic Excursion in Cats with Hypertrophic Cardiomyopathy. DOI: 10.1111/jvim.14697.",
};
const MACHADO = {
  source: "Machado et al. (2024)", doi: "10.1016/j.jvc.2024.08.002",
  bibliography: "Machado et al. (2024). Left atrial fractional shortening in cats: a comparison between two echocardiographic views. DOI: 10.1016/j.jvc.2024.08.002.",
};
const DESCRIPTIVE_NOTE = "Média ± DP dos controles; não é intervalo individual de normalidade e não permite classificação automática. Sedação não especificada na publicação. Interpretar com os demais achados.";
const SPALLA_POPULATION = "27 gatos controles saudáveis; idade mediana 4,8 anos (IIQ 2–7,9); aplicação ao peso de 3,7–5,2 kg recomendada pelos autores. Modo M anatômico em apical esquerdo de 4 câmaras, borda anterior e média de 5 ciclos consecutivos";
const MACHADO_POPULATION = "40 gatos controles; idade mediana 5,8 anos (IIQ 2,8–11), peso mediano 4,3 kg (IIQ 3,8–5,0). Extremos de idade e peso não publicados; IIQ não define elegibilidade. Borda interna a borda interna, média de 3 ciclos; métodos não intercambiáveis";

function hasMeasurement(value: unknown): boolean {
  if (typeof value !== "number" && typeof value !== "string") return false;
  const text = String(value).trim();
  if (!/^(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(text)) return false;
  const number = Number(text.replace(",", "."));
  return Number.isFinite(number) && number >= 0;
}

/** Source-bound cohort descriptions. Never convert a mean CI, observed range,
 * or mean ± SD into individual reference limits. Age >=12 months is a
 * conservative application policy, not a published age boundary. */
export function felineSupplementalReferences(
  measurements: Record<string, string>, species: string,
  context: EchoReferencePopulationContext = {},
): Record<string, EchoDiastolicReference> {
  if (!isFelineEchoSpecies(species)) return {};
  const result: Record<string, EchoDiastolicReference> = {};
  for (const key of FELINE_SUPPLEMENTAL_KEYS) {
    // Do not let an unavailable adult entry replace the kitten cohort's LAD.
    if (key === "AE_diametro_max" && isFelinePediatricContext(species, context.age)) continue;
    if (!hasMeasurement(measurements[key])) continue;
    const annular = key === "TAPSE" || key === "MAPSE";
    let issue = referencePopulationIssue(context, { minAgeMonths: 12, requirePositiveWeight: true,
      ...(annular ? { minWeightKg: 3.7, maxWeightKg: 5.2 } : {}) });
    if (!issue && key === "Fracao_encurtamento_AE"
        && ["AE_diametro_max", "AE_diametro_min"].every((diameter) => hasMeasurement(measurements[diameter])
          && Number(String(measurements[diameter]).replace(",", ".")) > 0)
        && measurements.AE_diametro_metodo === "2d_eixo_longo_fim_sistole"
        && measurements.AE_funcao_metodo === "felino_modo_m_eixo_curto") {
      issue = "As confirmações de técnica dos mesmos diâmetros atriais estão em conflito: LAD em 2D e função em modo M. Revise a aquisição antes de comparar a fração de encurtamento do AE.";
    }
    let instruction: string;
    let text = "";
    let acquisition = "";
    if (key === "TAPSE") {
      instruction = "Confirme TAPSE por modo M anatômico em apical esquerdo de 4 câmaras, cursor paralelo à parede livre do VD, borda anterior e média de 5 ciclos.";
      if (measurements.TAPSE_metodo === "felino_modo_m_anatomico_apical") {
        text = "9,02 ± 2,18 mm";
        acquisition = "TAPSE: cursor paralelo à parede livre do VD";
      }
    } else if (key === "MAPSE") {
      instruction = "Confirme MAPSE por modo M anatômico em apical esquerdo de 4 câmaras e selecione anel lateral ou septal; borda anterior e média de 5 ciclos.";
      if (measurements.MAPSE_metodo === "felino_modo_m_anatomico_apical_lateral") {
        text = "5,89 ± 0,65 mm";
        acquisition = "MAPSE lateral: cursor paralelo à parede livre do VE";
      } else if (measurements.MAPSE_metodo === "felino_modo_m_anatomico_apical_septal") {
        text = "5,22 ± 0,59 mm";
        acquisition = "MAPSE septal: cursor paralelo ao septo interventricular";
      }
    } else if (key === "AE_diametro_max") {
      instruction = "Confirme diâmetro máximo do AE em 2D, eixo longo paraesternal direito de 4 câmaras, fim da sístole antes da abertura mitral.";
      if (measurements.AE_diametro_metodo === "2d_eixo_longo_fim_sistole") {
        text = "Mediana 14,8 mm (IIQ 13,6–15,6 mm)";
        acquisition = "Diâmetro máximo do AE por 2D em eixo longo paraesternal direito de 4 câmaras, no quadro anterior à abertura mitral";
      }
    } else {
      instruction = "Confirme a técnica da fração de encurtamento do AE: modo M em eixo curto na base cardíaca ou 2D em eixo longo de 4 câmaras, paraesternais direitos; borda interna e média de 3 ciclos.";
      if (measurements.AE_funcao_metodo === "felino_modo_m_eixo_curto") {
        text = "29,4 ± 4,5 %";
        acquisition = "FSAE por modo M em eixo curto paraesternal direito na base cardíaca";
      } else if (measurements.AE_funcao_metodo === "felino_2d_eixo_longo") {
        text = "29,4 ± 5,5 %";
        acquisition = "FSAE por 2D em eixo longo paraesternal direito de 4 câmaras; dimensões paralelas ao anel mitral, máxima no fim da sístole antes da abertura mitral e mínima no fim da diástole";
      }
    }
    result[key] = issue || !text
      ? { text: "—", source: "", doi: "", statistic: "", bibliography: "", kind: "unconfirmed", note: issue || instruction }
      : { ...(annular ? SPALLA : MACHADO), text, statistic: key === "AE_diametro_max" ? "median_iqr" : "mean_sd", kind: "descriptive",
        note: `${annular ? SPALLA_POPULATION : MACHADO_POPULATION}. ${acquisition}. ${key === "AE_diametro_max"
          ? "Mediana e intervalo interquartil dos controles; não é intervalo individual de normalidade e não permite classificação automática. Sedação não especificada na publicação. Interpretar com os demais achados."
          : DESCRIPTIVE_NOTE}` };
  }
  return result;
}
