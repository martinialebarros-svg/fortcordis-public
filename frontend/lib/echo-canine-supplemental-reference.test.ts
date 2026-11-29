import { describe, expect, it } from "vitest";
import { CANINE_PULMONARY_FLOW_METHOD, canineSupplementalReferences } from "./echo-canine-supplemental-reference";

const measurements = { DIVEd: "33", DIVEd_normalizado: "1.68", VE_tecnica_relatorio: "modo_m", Vmax_pulmonar: "0.9", Vmax_aorta: "1.2", Pulmonar_fluxo_metodo: CANINE_PULMONARY_FLOW_METHOD };
const population = { age: "4 anos", weightKg: 10 };
const resolve = (changes: Record<string, string> = {}, context = population) => canineSupplementalReferences({ ...measurements, ...changes }, "Canina", context);

describe("canine supplemental publication evidence", () => {
  it("distinguishes prediction intervals, descriptive data and inconsistent aortic evidence", () => {
    const before = { ...measurements };
    const refs = canineSupplementalReferences(Object.freeze(measurements), "Canina", population);
    expect(refs.DIVEd_normalizado).toMatchObject({ kind: "reference_interval", min: 1.27, max: 1.85, statistic: "prediction_interval_95", doi: "10.1111/j.1939-1676.2004.tb02551.x" });
    expect(refs.Vmax_pulmonar).toMatchObject({ kind: "descriptive", text: "0,95 ± 0,18 m/s", statistic: "mean_sd" });
    expect(refs.Vmax_pulmonar).not.toHaveProperty("min");
    expect(refs.Vmax_pulmonar).not.toHaveProperty("max");
    expect(refs.Vmax_aorta).toMatchObject({ kind: "unconfirmed", bibliography: "", source: "", doi: "" });
    expect(refs.Vmax_aorta.note).toContain("inconsistentes");
    expect(measurements).toEqual(before);
  });
  it.each(["Felina", "Dogfish", "Caniformia", ""])("does not extrapolate to %s", (species) => {
    expect(canineSupplementalReferences(measurements, species, population)).toEqual({});
  });
  it.each(["Dog", "cães", "canino"])("accepts the exact supported species alias %s", (species) => {
    expect(canineSupplementalReferences(measurements, species, population)).toEqual(resolve());
  });
  it.each(["", "3 meses", "1–2 anos", "−4 anos", "4 anos 1 ano", "2022"])("blocks missing, ambiguous and juvenile age %s", (age) => {
    const refs = resolve({}, { ...population, age });
    expect(refs.DIVEd_normalizado.kind).toBe("unconfirmed");
    expect(refs.Vmax_pulmonar.kind).toBe("unconfirmed");
    expect(refs.DIVEd_normalizado.bibliography).toBe("");
  });
  it.each([1.99, 7.01, 15])("honors the pulmonary study age domain for %s years", (years) => {
    expect(resolve({}, { ...population, age: `${years} anos` }).Vmax_pulmonar.kind).toBe("unconfirmed");
  });
  it.each([2, 7])("includes the observed pulmonary age boundary %s", (years) => {
    expect(resolve({}, { ...population, age: `${years} anos` }).Vmax_pulmonar.kind).toBe("descriptive");
  });
  it.each([4.39, 33.31, 0, Infinity])("blocks pulmonary weight %s", (weightKg) => {
    expect(resolve({}, { ...population, weightKg }).Vmax_pulmonar.kind).toBe("unconfirmed");
  });
  it.each([4.4, 33.3])("includes observed pulmonary weight %s", (weightKg) => {
    expect(resolve({}, { ...population, weightKg }).Vmax_pulmonar.kind).toBe("descriptive");
  });
  it.each(["", "cw", "pw_direita", "outro"])("requires the confirmed pulmonary acquisition %s", (method) => {
    expect(resolve({ Pulmonar_fluxo_metodo: method }).Vmax_pulmonar.kind).toBe("unconfirmed");
  });
  it("requires mode M, current compatible index, positive resolved length and explicit population", () => {
    const changes: Record<string, string>[] = [{ VE_tecnica_relatorio: "2d" }, { DIVEd_normalizado: "1.85" }, { DIVEd: "3.3" }, { DIVEd: "0" }, { DIVEd: "" }, { DIVEd: "0x21" }];
    for (const change of changes) {
      expect(resolve(change).DIVEd_normalizado.kind).toBe("unconfirmed");
    }
    expect(canineSupplementalReferences(measurements, "Canina").DIVEd_normalizado.kind).toBe("unconfirmed");
    expect(resolve({ unidade_confirmada_DIVEd: "cm" }).DIVEd_normalizado.kind).toBe("reference_interval");
    expect(resolve({ DIVEd: "33,0", DIVEd_normalizado: "1,68" }).DIVEd_normalizado.kind).toBe("reference_interval");
  });
  it.each([2.2, 95])("includes Cornell weight boundary %s with a compatible index", (weightKg) => {
    const index = (33 / 10 / weightKg ** 0.294).toFixed(2);
    expect(resolve({ DIVEd_normalizado: index }, { ...population, weightKg }).DIVEd_normalizado.kind).toBe("reference_interval");
  });
  it.each([2.19, 95.01])("rejects Cornell weight extrapolation %s", (weightKg) => {
    expect(resolve({}, { ...population, weightKg }).DIVEd_normalizado.kind).toBe("unconfirmed");
  });
  it.each(["0x10", "Infinity", "NaN", "-1", "1e2", "true"])("rejects nondecimal measured inputs %s", (value) => {
    expect(canineSupplementalReferences({ Vmax_pulmonar: value, DIVEd_normalizado: value, Vmax_aorta: value }, "Canina", population)).toEqual({});
  });
  it("never derives a missing index or overwrites the input", () => {
    expect(canineSupplementalReferences({ DIVEd: "33", VE_tecnica_relatorio: "modo_m" }, "Canina", population)).toEqual({});
  });
});
