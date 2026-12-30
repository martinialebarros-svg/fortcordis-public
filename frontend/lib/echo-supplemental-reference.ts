import { normalizeEchoSpecies } from "./echo-species";
import { felineSupplementalReferences } from "./echo-feline-supplemental-reference";
import { canineSupplementalReferences } from "./echo-canine-supplemental-reference";
import type { EchoDiastolicReference } from "./echo-diastolic-reference-types";

/** Publication-specific evidence independent of the editable weight catalogue. */
export function echoSupplementalReferences(
  measurements: Record<string, string>, species: string,
  context: { age?: unknown; weightKg?: unknown; breed?: unknown } = {},
): Record<string, EchoDiastolicReference> {
  const invalidOrigins = ["AE_diametro_max", "AE_diametro_min"].filter(key =>
    measurements[key] !== undefined && measurements[key] !== ""
    && !/^(?:[0-9]+(?:[.,][0-9]+)?|[.,][0-9]+)$/.test(String(measurements[key]).trim()));
  if (invalidOrigins.length) {
    measurements = { ...measurements };
    for (const key of invalidOrigins) delete measurements[key];
    delete measurements.Fracao_encurtamento_AE;
  }
  if (normalizeEchoSpecies(species) === "Felina") return felineSupplementalReferences(measurements, species, context);
  if (normalizeEchoSpecies(species) === "Canina") return canineSupplementalReferences(measurements, species, context);
  return {};
}
