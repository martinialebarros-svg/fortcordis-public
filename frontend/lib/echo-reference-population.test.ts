import { describe, expect, it } from "vitest";
import type { ReferenciaEco } from "@/app/laudos/types/referencia-eco";
import { parseEchoAgeMonths, referencePopulationIssue } from "./echo-reference-population";
import { echoDiastolicReferences } from "./echo-diastolic-reference";
import { resolveEchoReferenceForMeasurements, selectEchoReferenceFromCatalog } from "./echo-reference-policy";

const measured = { Onda_E: "0.7", Onda_A: "0.5", E_A: "1.4", TD: "65", TRIV: "45", e_doppler: "0.1", a_doppler: "0.08", E_E_linha: "7", doppler_tecidual_relacao: "1.25" };
const feline = { ...measured, Diastolica_metodo: "felino_adulto_nao_sedado_pw_apical_clique_aortico", Diastolica_ondas: "separadas", TDI_metodo: "felino_pw_anel_lateral", TDI_ondas: "separadas" };
const canine = { ...measured, Diastolica_metodo: "canino_2a6_anos_nao_sedado_pw_apical_fim_fluxo", Diastolica_ondas: "separadas", TDI_metodo: "canino_pw_anel_septal_choi", TDI_ondas: "separadas" };

describe("explicit study population eligibility", () => {
  it.each([["3 meses", 3], ["3m (estimada)", 3], ["1 ano e 2 meses", 14], ["6 semanas", 42 / 30.4375], ["30 dias", 30 / 30.4375]] as const)("parses only explicit duration %s", (age, months) => {
    expect(parseEchoAgeMonths(age)).toBeCloseTo(months, 12);
  });
  it.each([undefined, null, "", "12", "filhote", "1–2 semanas", "1-2 anos", "−3 meses", "-3 meses", "1 mes 1 mes", "0–11 meses (estimada pelo ano)", "٣ meses"])("does not infer age from %s", (age) => {
    expect(parseEchoAgeMonths(age)).toBeNull();
    expect(referencePopulationIssue({ age }, { minAgeMonths: 12 })).toContain("idade precisa");
  });
  it.each([null, undefined, true, 0, -1, Infinity, "NaN", "0x4", "0b100", "4_3", "٤"])("does not authorize malformed weight %s", (weightKg) => {
    expect(referencePopulationIssue({ age: "3 anos", weightKg }, { requirePositiveWeight: true })).toContain("peso positivo");
  });
  it("honors inclusive numeric endpoints and a published strict age criterion", () => {
    const domain = { minAgeMonths: 12, minAgeExclusive: true, minWeightKg: 2, maxWeightKg: 6 };
    expect(referencePopulationIssue({ age: "1 ano", weightKg: 4 }, domain)).toContain("Idade fora");
    for (const weightKg of [2, 6, "2,0", "6e0"]) expect(referencePopulationIssue({ age: "1 ano 1 dia", weightKg }, domain)).toBeNull();
    for (const weightKg of [1.99, 6.01]) expect(referencePopulationIssue({ age: "2 anos", weightKg }, domain)).toContain("Peso fora");
  });
  it("keeps Disatian applicable to three months while excluding adult-only comparators", () => {
    const refs = echoDiastolicReferences(feline, "Felina", { age: "3 meses", weightKg: 1.5 });
    for (const key of ["Onda_E", "Onda_A", "E_A", "TRIV"]) expect(refs[key].kind).toBe("descriptive");
    for (const key of ["TD", "e_doppler", "a_doppler", "E_E_linha"]) expect(refs[key]).toMatchObject({ kind: "unconfirmed", doi: "", source: "" });
    for (const age of ["2 meses", "20 anos"]) expect(echoDiastolicReferences(feline, "Felina", { age, weightKg: 4 }).Onda_E.kind).toBe("unconfirmed");
    expect(echoDiastolicReferences(feline, "Felina", { age: "19 anos", weightKg: 4 }).Onda_E.kind).toBe("descriptive");
  });
  it("gates lateral and septal TDI by their separate populations", () => {
    for (const context of [{ age: "1 ano", weightKg: 4 }, { age: "2 anos", weightKg: 1.9 }, { age: "2 anos", weightKg: 6.1 }]) {
      expect(echoDiastolicReferences(feline, "Felina", context).e_doppler.kind).toBe("unconfirmed");
    }
    expect(echoDiastolicReferences(feline, "Felina", { age: "1 ano 1 dia", weightKg: 2 }).e_doppler.kind).toBe("descriptive");
    const septal = { ...feline, TDI_metodo: "felino_pw_anel_septal" };
    expect(echoDiastolicReferences(septal, "Felina", { age: "3 anos", weightKg: 4 }).e_doppler.kind).toBe("descriptive");
    expect(echoDiastolicReferences(septal, "Felina", { age: "3 anos 1 dia", weightKg: 4 }).e_doppler.kind).toBe("unconfirmed");
  });
  it("requires current patient context despite a saved adult protocol", () => {
    expect(echoDiastolicReferences(feline, "Felina").Onda_E.kind).toBe("unconfirmed");
    for (const context of [undefined, { age: "3 meses", weightKg: 10 }, { age: "3 anos", weightKg: 4.1 }, { age: "7 anos", weightKg: 10 }]) {
      const refs = echoDiastolicReferences(canine, "Canina", context);
      expect(refs.TD.kind).toBe("unconfirmed");
      expect(refs.Onda_E).toMatchObject({ kind: "descriptive", statistic: "reference_interval_95" });
      expect(refs.Onda_E.note).toContain("Domínio etário dos controles não reconciliado");
      expect(refs.Onda_E).not.toHaveProperty("min");
      expect(refs.Onda_E).not.toHaveProperty("max");
    }
    expect(echoDiastolicReferences(canine, "Canina", { age: "2 anos", weightKg: 4.2 }).TD.kind).toBe("descriptive");
    expect(echoDiastolicReferences(canine, "Canina", { age: "6 anos", weightKg: 37.4 }).TD.kind).toBe("descriptive");
  });
  it("preserves fusion priority and recorded values when the population is ineligible", () => {
    const raw = Object.freeze({ ...feline, Diastolica_ondas: "fundidas" });
    const refs = echoDiastolicReferences(raw, "Felina", { age: "2 meses", weightKg: 1 });
    expect(refs.Onda_E.kind).toBe("uninterpretable");
    expect(raw.Onda_E).toBe("0.7");
  });
  it("honors Choi and Wess endpoints without borrowing their neighboring populations", () => {
    for (const [age, weightKg] of [["1 ano", 1.3], ["9,6 anos", 14]] as const) {
      expect(echoDiastolicReferences(canine, "Canina", { age, weightKg }).e_doppler.kind).toBe("descriptive");
    }
    for (const [age, weightKg] of [["11 meses", 10], ["9,6 anos 1 dia", 10], ["3 anos", 14.1]] as const) {
      expect(echoDiastolicReferences(canine, "Canina", { age, weightKg }).e_doppler.kind).toBe("unconfirmed");
    }
    const basal = { ...canine, TDI_metodo: "canino_pw_basal_lateral_wess" };
    for (const [age, weightKg] of [["1 ano", 3], ["14 anos", 55]] as const) {
      expect(echoDiastolicReferences(basal, "Canina", { age, weightKg }).e_doppler.kind).toBe("descriptive");
    }
    for (const [age, weightKg] of [["14 anos 1 dia", 10], ["3 anos", 2.9], ["3 anos", 55.1]] as const) {
      expect(echoDiastolicReferences(basal, "Canina", { age, weightKg }).e_doppler.kind).toBe("unconfirmed");
    }
  });
});

describe("adult canine catalog cannot imply a patient's age", () => {
  const raw = { id: 1, especie: "Canina", peso_kg: 10, lvid_d_min: 20, lvid_d_max: 40, fs_min: 25, fs_max: 45, fs_source: "adult source" } as ReferenciaEco;
  it.each([undefined, null, "3 meses", "11 meses", "1–2 anos", "filhote"])("blocks automatic ranges for %s and retains original catalog", (age) => {
    const result = resolveEchoReferenceForMeasurements(raw, {}, 10, age)!;
    expect(result).toMatchObject({ lvid_d_min: null, fs_min: null, catalog_ranges: { lvid_d: { min: 20, max: 40 }, fs: { min: 25, max: 45 } } });
    expect(result.range_metadata?.fs.status).toBe("unavailable");
    expect(result.fs_source).toBeUndefined();
    expect(raw.fs_min).toBe(25);
  });
  it("accepts a fresh adult response and does not revive stale candidates after changing age", () => {
    const adult = resolveEchoReferenceForMeasurements(raw, {}, 10, "1 ano")!;
    expect(adult.lvid_d_min).toBe(20);
    const juvenile = resolveEchoReferenceForMeasurements(adult, {}, 10, "3 meses")!;
    expect(juvenile.lvid_d_min).toBeNull();
    expect(resolveEchoReferenceForMeasurements(juvenile, {}, 10, "3 anos")?.lvid_d_min).toBeNull();
    expect(selectEchoReferenceFromCatalog([raw], 10, "Canina", "3 anos")?.lvid_d_min).toBe(20);
    expect(selectEchoReferenceFromCatalog([raw], 10, "Canina")?.lvid_d_min).toBeNull();
  });
  it.each(["Canina", "Felina"] as const)("also withholds custom Doppler and adult FS/LA:Ao for %s with no age", (especie) => {
    const catalog = { ...raw, especie, peso_kg: 4, mv_e_min: 0.7, mv_e_max: 1.2, la_ao_min: 0.8, la_ao_max: 1.6 };
    const result = resolveEchoReferenceForMeasurements(catalog, {}, 4)!;
    expect(result).toMatchObject({ fs_min: null, la_ao_min: null, mv_e_min: null, catalog_ranges: { mv_e: { min: 0.7, max: 1.2 } } });
    expect(result.range_metadata?.la_ao).not.toHaveProperty("clinical_threshold");
  });
  it.each(["Canina", "Felina"] as const)("does not let low-weight fallback restore an unconfirmed adult range for %s", (especie) => {
    for (const age of ["adulto", "1–2 anos", "1–2 meses", "−3 anos"]) {
      const result = selectEchoReferenceFromCatalog([], 2, especie, age)!;
      expect(result.lvid_d_min).toBeNull();
      expect(result.lvid_d_max).toBeNull();
      expect(result.range_metadata?.lvid_d.status).not.toBe("published");
    }
    const adult = selectEchoReferenceFromCatalog([{ ...raw, especie, peso_kg: 2 }], 2, especie, "3 anos")!;
    expect(resolveEchoReferenceForMeasurements(adult, {}, 2, null)?.lvid_d_min).toBeNull();
  });
});
