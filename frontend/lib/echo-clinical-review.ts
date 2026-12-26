import {
  derivarLegadoDeEcocardiogramaEstruturado,
  type EcocardiogramaEstruturadoPersistido,
  type QualitativaEcoLegada,
} from "./ecocardiograma-estruturado";

export const CLINICAL_ECHO_FIELDS = [
  "valva_mitral", "valva_aortica", "valva_tricuspide", "valva_pulmonar",
  "atrio_esquerdo", "ventriculo_esquerdo", "funcao_sistolica_ve", "funcao_diastolica",
  "atrio_direito", "ventriculo_direito", "septos", "aorta", "arteria_pulmonar", "pericardio", "conclusao",
] as const;
export type ClinicalEchoField = typeof CLINICAL_ECHO_FIELDS[number];

/**
 * Whether the saved description says the same as the structured texts. Reading a
 * saved description drops indentation, so only whitespace differences are ignored.
 */
export function structuredMatchesOfficialText(
  structured: EcocardiogramaEstruturadoPersistido,
  official: QualitativaEcoLegada,
): boolean {
  const derived = derivarLegadoDeEcocardiogramaEstruturado(structured).qualitativa;
  const compact = (value: string) => value.replace(/\s+/g, " ").trim();
  return (Object.keys(derived) as Array<keyof QualitativaEcoLegada>)
    .every((key) => compact(derived[key]) === compact(official[key] || ""));
}

export interface ClinicalReviewSnapshot {
  exam_context: { species: string | null; breed: string | null; age: string | null; weight_kg: number | null };
  exam_date: string | null;
  current_measurements: Record<string, string>;
  current_fields: Partial<Record<ClinicalEchoField, string>>;
  report_context: {
    structured_active: boolean;
    descriptive_text: string;
    clinical_history: string;
    observations: string;
    heart_rate: string;
    rhythm: string;
    exam_condition: string;
  };
}

export function createClinicalReviewSnapshot(input: {
  patient: { especie: string; raca: string; idade: string; data_exame: string };
  weightKg: number | null;
  measurements: Record<string, string>;
  structured: EcocardiogramaEstruturadoPersistido;
  qualitative: QualitativaEcoLegada;
  conclusion: string;
  clinicalHistory?: string;
  observations: string;
  header: { fc: string; ritmo: string; estado: string };
}): ClinicalReviewSnapshot {
  const fields: Partial<Record<ClinicalEchoField, string>> = {};
  if (input.structured.usar_no_laudo) {
    for (const key of CLINICAL_ECHO_FIELDS) {
      const value = input.structured.textos[key];
      if (value?.trim()) fields[key] = value;
    }
  }
  fields.conclusao = input.conclusion;
  return {
    exam_context: {
      species: input.patient.especie || null,
      breed: input.patient.raca || null,
      age: input.patient.idade || null,
      weight_kg: input.weightKg,
    },
    exam_date: input.patient.data_exame || null,
    current_measurements: Object.fromEntries(Object.entries(input.measurements).sort(([a], [b]) => a.localeCompare(b))),
    current_fields: fields,
    report_context: {
      structured_active: input.structured.usar_no_laudo,
      descriptive_text: Object.entries(input.qualitative).filter(([, value]) => value.trim()).map(([key, value]) => `${key}: ${value}`).join("\n"),
      clinical_history: input.clinicalHistory || "",
      observations: input.observations,
      heart_rate: input.header.fc,
      rhythm: input.header.ritmo,
      exam_condition: input.header.estado,
    },
  };
}

export interface ClinicalReviewSource {
  source_id: string;
  title: string;
  year: number | null;
  url: string;
  doi?: string | null;
  study_type: string;
  species: string[];
  limitations: string;
  verified_at: string;
  summary: string;
  origin: "curated" | "external";
}

export interface ClinicalReviewFinding {
  id: string;
  kind: "alert" | "correction" | "phrase" | "conclusion";
  severity: "info" | "warning" | "critical";
  field_key: string | null;
  title: string;
  message: string;
  suggested_text: string | null;
  original_text: string;
  basis: Array<{ field: string; value: string }>;
  source_ids: string[];
  evidence_note: string;
  apply_allowed: boolean;
}

export interface ClinicalReview {
  request_id: string;
  review_id: string;
  snapshot_hash: string;
  generated_at: string;
  summary: string;
  findings: ClinicalReviewFinding[];
  missing_information: string[];
  sources: ClinicalReviewSource[];
  literature: { status: "not_requested" | "available" | "unavailable" | "no_results"; message: string; searched_at: string | null };
  limitations: string[];
  /** Suggestions withheld by server validation: the reason, never the claim. */
  discarded?: Array<{ code: string; message: string; field_key: string | null }>;
}

export function clinicalSourceUrl(value: string): string | undefined {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : undefined;
  } catch {
    return undefined;
  }
}
