export type EchoReferencePopulationContext = { age?: unknown; weightKg?: unknown; breed?: unknown };
export type EchoReferencePopulation = {
  minAgeMonths?: number; maxAgeMonths?: number;
  minAgeExclusive?: boolean;
  minWeightKg?: number; maxWeightKg?: number; requirePositiveWeight?: boolean;
};

/** Explicit durations only. Ranges and year-only estimates do not establish
 * an individual study domain. Keep punctuation so a dash cannot join digits. */
export function parseEchoAgeMonths(age: unknown): number | null {
  const text = String(age ?? "").trim().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/\s*\(estimada\)$/, "");
  const tokens = [...text.matchAll(/(\d+(?:[.,]\d+)?)\s*(anos?|years?|a|y|mes(?:es)?|months?|m|dias?|days?|d|semanas?|weeks?|w)\b/g)];
  if (!tokens.length) return null;
  const units = tokens.map((token) => /^(?:a|y)/.test(token[2]) ? "years" : /^m/.test(token[2]) ? "months" : /^(?:s|w)/.test(token[2]) ? "weeks" : "days");
  if (new Set(units).size !== units.length) return null;
  let remaining = text;
  for (const token of [...tokens].reverse()) remaining = remaining.slice(0, token.index) + " " + remaining.slice(token.index! + token[0].length);
  if (remaining.replace(/[\s,;+]|\be\b|\band\b/g, "")) return null;
  const months = tokens.reduce((sum, token) => {
    const unit = token[2];
    return sum + Number(token[1].replace(",", ".")) * (/^(?:a|y)/.test(unit) ? 12 : /^m/.test(unit) ? 1 : /^(?:s|w)/.test(unit) ? 7 / 30.4375 : 1 / 30.4375);
  }, 0);
  return Number.isFinite(months) && months >= 0 ? months : null;
}

export function referencePopulationIssue(context: EchoReferencePopulationContext | undefined, domain: EchoReferencePopulation): string | null {
  if (domain.minAgeMonths !== undefined || domain.maxAgeMonths !== undefined) {
    const age = parseEchoAgeMonths(context?.age);
    if (age === null) return "Informe idade precisa para confirmar a população do estudo; idade ausente ou ambígua não confirma elegibilidade.";
    if ((domain.minAgeMonths !== undefined && (age < domain.minAgeMonths || (domain.minAgeExclusive && age === domain.minAgeMonths)))
      || (domain.maxAgeMonths !== undefined && age > domain.maxAgeMonths)) {
      return "Idade fora da população adotada para este estudo; referência não aplicada.";
    }
  }
  if (domain.requirePositiveWeight || domain.minWeightKg !== undefined || domain.maxWeightKg !== undefined) {
    const value = context?.weightKg;
    const raw = typeof value === "number" || typeof value === "string" ? String(value).trim() : "";
    const weight = /^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)(?:e[+-]?\d+)?$/i.test(raw) ? Number(raw.replace(",", ".")) : NaN;
    if (!Number.isFinite(weight) || weight <= 0) return "Informe peso positivo e finito para confirmar a população do estudo.";
    if ((domain.minWeightKg !== undefined && weight < domain.minWeightKg)
      || (domain.maxWeightKg !== undefined && weight > domain.maxWeightKg)) {
      return "Peso fora da população adotada para este estudo; referência não aplicada.";
    }
  }
  return null;
}
