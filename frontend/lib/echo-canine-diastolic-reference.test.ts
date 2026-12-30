import { describe, expect, it } from "vitest";
import {
  CANINE_FLOW_SCHOBER, CANINE_FLOW_SCHOBER_CLICK, CANINE_FLOW_SCHOBER_ECG, STEPIEN_TDI_METHOD,
  TSAI_TDI_METHOD, VURUCU_TDI_METHOD, canineDiastolicReferences,
} from "./echo-canine-diastolic-reference";
import { echoDiastolicReferences } from "./echo-diastolic-reference";
import parityFixture from "../../backend/tests/fixtures/echo_canine_diastolic_parity.json";

type Evidence = { kind: string; statistic: string; doi: string; numeric_text: string; min?: number; max?: number };
const evidence: Record<string, Evidence> = parityFixture.evidence;
const raw = parityFixture.measurements;
const protocol = { Diastolica_metodo: "canino_2a6_anos_nao_sedado_pw_apical_fim_fluxo", Diastolica_ondas: "separadas", TDI_metodo: "canino_pw_anel_septal_choi", TDI_ondas: "separadas" };

describe("method-specific canine diastolic publication evidence", () => {
  it.each(parityFixture.cases)("shares the numerical/statistical PDF contract: $id", ({ species, protocol: acquisition, expected }) => {
    const measured = { ...raw, ...acquisition } as Record<string, string>;
    const before = { ...measured };
    const refs = canineDiastolicReferences(measured, species, { age: "3 anos", weightKg: 10 });
    const actual = Object.fromEntries(Object.entries(refs).map(([key, ref]) => [key, {
      kind: ref.kind, statistic: ref.statistic,
      doi: ["descriptive", "reference_interval"].includes(ref.kind) ? ref.doi : "",
      numeric_text: ["descriptive", "reference_interval"].includes(ref.kind) ? ref.text.replace(/^IR95%:\s*/, "") : "",
      ...(ref.kind === "reference_interval" ? { min: ref.min, max: ref.max } : {}),
    }]));
    expect(actual).toEqual(Object.fromEntries(Object.entries(expected).map(([key, id]) => [key, evidence[id!]])));
    expect(measured).toEqual(before);
  });

  it.each(["Canina", "canino", "CANINOS", " Canine ", "Cão", "cães", "cachorro", "Dog", "dogs"])
    ("uses exact aliases and preserves stored values: %s", (species) => {
      const measured = Object.freeze({ ...raw, ...protocol });
      expect(echoDiastolicReferences(measured, species, { age: "3 anos", weightKg: 10 })).toEqual(canineDiastolicReferences(measured, "Canina", { age: "3 anos", weightKg: 10 }));
      expect(measured.E_A).toBe("0.70");
    });
  it.each(["Caniformia", "Dogfish", "Cattle", "Caniniforme", ""])("does not use prefix inference: %s", (species) => {
    expect(canineDiastolicReferences({ ...raw, ...protocol }, species, { age: "3 anos", weightKg: 10 })).toEqual({});
  });
  it("keeps published E RI neutral without an age domain and never calculates mean ± 2SD", () => {
    const refs = canineDiastolicReferences({ ...raw, ...protocol }, "Canina", { age: "3 anos", weightKg: 10 });
    expect(refs.Onda_E).toMatchObject({ kind: "descriptive", statistic: "reference_interval_95" });
    expect(refs.Onda_E.note).toContain("55–171 bpm");
    for (const [key, ref] of Object.entries(refs)) {
      if (key === "Onda_E") continue;
      expect(ref).not.toHaveProperty("min");
      expect(ref).not.toHaveProperty("max");
      if (ref.kind === "descriptive") expect(ref.note).toContain("não é intervalo individual");
    }
    expect(refs.E_TRIV).toMatchObject({ kind: "unconfirmed", source: "", doi: "" });
  });
  it.each([
    ["3 meses", "0,37–0,68 m/s", "31–62 ms"],
    ["2 anos", "0,35–0,67 m/s", "40–65 ms"],
    ["4 anos", "0,39–0,64 m/s", "43–63 ms"],
    ["6 anos", "0,45–0,70 m/s", "41–65 ms"],
    ["10 anos", "0,45–0,78 m/s", "41–73 ms"],
    ["19 anos", "0,45–0,78 m/s", "41–73 ms"],
  ])("selects the published age quantiles for %s", (age, lateWave, relaxationTime) => {
    const refs = canineDiastolicReferences({ ...raw, Diastolica_metodo: CANINE_FLOW_SCHOBER_ECG,
      Diastolica_ondas: "separadas" }, "Canina", { age, weightKg: 10 });
    expect(refs.Onda_A.text).toBe(`P10–P90: ${lateWave}`);
    expect(refs.TRIV.text).toBe(`P10–P90: ${relaxationTime}`);
    expect(refs.TRIV.note).toContain("traçados distintos com ECG");
    expect(refs.TRIV.min).toBeUndefined();
  });

  it.each([
    { age: "2 meses", weightKg: 10 }, { age: "20 anos", weightKg: 10 },
    { age: "3–5 anos", weightKg: 10 }, { age: "10 anos", weightKg: 43.1 },
    { age: "10 anos", weightKg: 1.9 }, { age: "10 anos" }, { weightKg: 10 },
  ])("does not extend published quantiles to an ineligible population %j", (context) => {
    const refs = canineDiastolicReferences({ ...raw, Diastolica_metodo: CANINE_FLOW_SCHOBER_ECG,
      Diastolica_ondas: "separadas" }, "Canina", context);
    expect(refs.Onda_A.kind).toBe("unconfirmed");
    expect(refs.TRIV.kind).toBe("unconfirmed");
  });

  it("keeps the ECG TRIV independent and withholds disease-specific E/TRIV cuts if waves are not separable", () => {
    const withProtocol = (Diastolica_metodo: string, Diastolica_ondas: string) =>
      canineDiastolicReferences({ ...raw, Diastolica_metodo, Diastolica_ondas }, "Canina", { age: "15 anos", weightKg: 10 });
    expect(withProtocol(CANINE_FLOW_SCHOBER, "separadas").TRIV.kind).toBe("unconfirmed");
    expect(withProtocol(CANINE_FLOW_SCHOBER_ECG, "fundidas").TRIV.kind).toBe("descriptive");
    expect(withProtocol(CANINE_FLOW_SCHOBER_CLICK, "nao_confirmadas").E_TRIV.kind).toBe("unconfirmed");
    expect(withProtocol(CANINE_FLOW_SCHOBER_CLICK, "fundidas").E_TRIV.kind).toBe("uninterpretable");
    const reference = withProtocol(CANINE_FLOW_SCHOBER_CLICK, "separadas").E_TRIV;
    expect(reference).toMatchObject({ kind: "descriptive", statistic: "disease_roc_cutoff" });
    expect(reference.note).toContain("2,50 em 45 cães");
    expect(reference.note).toContain("1,88 em 18 cães");
    expect(reference.note).toContain("E em cm/s e TRIV em ms");
    expect(reference.max).toBeUndefined();
  });
  it("does not use generic annular or color TDI values as basal PW", () => {
    const refs = canineDiastolicReferences({ ...raw, ...protocol, TDI_metodo: "canino_pw_basal_lateral_wess" }, "Canina", { age: "3 anos", weightKg: 10 });
    expect(refs.e_doppler.text).toBe("0,1041 ± 0,0294 m/s");
    expect(refs.a_doppler.text).toBe("0,0906 ± 0,0247 m/s");
    expect(refs.e_doppler.note).toContain("amostra de 5 mm");
    expect(refs.e_doppler.note).toContain("segmento basal lateral");
    expect(refs.E_E_linha.kind).toBe("unconfirmed");
    expect(refs.doppler_tecidual_relacao.kind).toBe("unconfirmed");
    expect(canineDiastolicReferences({ ...raw, ...protocol, TDI_metodo: "color_lateral" }, "Canina", { age: "3 anos", weightKg: 10 }).e_doppler.kind).toBe("unconfirmed");
  });
  it("uses the Maltese lateral-annular cohort in its age and weight domain and gates E/e′ on both acquisitions", () => {
    const measured = { ...raw, ...protocol, TDI_metodo: TSAI_TDI_METHOD };
    const context = { age: "8 meses", weightKg: 4, breed: " Maltês " };
    const refs = canineDiastolicReferences(measured, "Canina", context);
    for (const [key, text] of Object.entries({
      e_doppler: "0,0804 ± 0,0122 m/s",
      a_doppler: "0,0583 ± 0,0103 m/s",
      doppler_tecidual_relacao: "1,40 ± 0,19",
      E_E_linha: "9,13 ± 1,86",
    })) {
      expect(refs[key]).toMatchObject({ text, kind: "descriptive", statistic: "mean_sd", doi: "10.4142/jvs.2021.22.e60" });
      expect(refs[key]).not.toHaveProperty("min");
    }
    expect(canineDiastolicReferences({ ...measured, Diastolica_metodo: "outro" }, "Canina", context).E_E_linha.kind).toBe("unconfirmed");
    for (const wrongPopulation of [{ ...context, age: "6 meses" }, { ...context, weightKg: 6 }, { ...context, age: "8" }]) {
      expect(canineDiastolicReferences(measured, "Canina", wrongPopulation).e_doppler.kind).toBe("unconfirmed");
    }
    expect(canineDiastolicReferences({ ...measured, TDI_ondas: "fundidas" }, "Canina", context).E_E_linha.kind).toBe("uninterpretable");
  });
  it("keeps the Whippet lateral-basal and French Bulldog septal-annular ranges neutral", () => {
    const whippet = canineDiastolicReferences({ ...raw, ...protocol, TDI_metodo: STEPIEN_TDI_METHOD }, "Canina", { age: "6 meses", weightKg: 10, breed: "Whippet" });
    expect(whippet.e_doppler).toMatchObject({ text: "IR95%: 0,07–0,29 m/s", kind: "descriptive", statistic: "reference_interval_95" });
    expect(whippet.a_doppler).toMatchObject({ text: "Mediana: 0,09 m/s", kind: "descriptive", statistic: "median" });
    expect(whippet.e_doppler.note).toContain("vista apical esquerda de 3 câmaras");
    expect(whippet.doppler_tecidual_relacao.kind).toBe("unconfirmed");
    const bulldog = canineDiastolicReferences({ ...raw, ...protocol, TDI_metodo: VURUCU_TDI_METHOD }, "Canina", { age: "4 anos", weightKg: 12, breed: "Buldogue Francês" });
    expect(bulldog.e_doppler.text).toBe("IR95%: 0,06–0,10 m/s");
    expect(bulldog.a_doppler.text).toBe("IR95%: 0,03–0,09 m/s");
    expect(bulldog.doppler_tecidual_relacao).toMatchObject({ text: "IR95%: 0,78–1,84", kind: "descriptive", statistic: "reference_interval_95" });
    expect(bulldog.E_E_linha.kind).toBe("unconfirmed");
    for (const ref of [whippet.e_doppler, bulldog.e_doppler, bulldog.a_doppler, bulldog.doppler_tecidual_relacao]) {
      expect(ref).not.toHaveProperty("min");
      expect(ref).not.toHaveProperty("max");
    }
  });
  it.each([
    [TSAI_TDI_METHOD, 4, ["Maltês", "MALTESE"], ["SRD", "Maltês mestiço"]],
    [STEPIEN_TDI_METHOD, 10, ["WHIPPET"], ["Greyhound", "Whippet Cruzado"]],
    [VURUCU_TDI_METHOD, 12, ["Buldogue Francês", "Bulldog  Francês", "FRENCH BULLDOG"], ["Bulldog Inglês", "Buldogue Francês / SRD"]],
  ])("requires a matching recorded breed for the explicit study %s", (method, weightKg, aliases, conflicts) => {
    const measured = { ...raw, ...protocol, TDI_metodo: method };
    for (const breed of aliases) {
      const context = { age: "2 anos", weightKg, breed };
      expect(canineDiastolicReferences(measured, "Canina", context).e_doppler.kind).toBe("descriptive");
      expect(canineDiastolicReferences({ ...measured, TDI_metodo: "outro" }, "Canina", context).e_doppler.kind).toBe("unconfirmed");
    }
    for (const breed of [...conflicts, undefined, " "]) {
      const ref = canineDiastolicReferences(measured, "Canina", { age: "2 anos", weightKg, breed }).e_doppler;
      expect(ref).toMatchObject({ kind: "unconfirmed", doi: "", text: "—" });
      expect(ref.note).toMatch(/raça/i);
    }
  });
  it("leaves no-value, invalid and conflicting species cases unresolved", () => {
    expect(canineDiastolicReferences({ ...protocol, Onda_E: "Infinity", Onda_A: "-1", TD: "not numeric" }, "Canina", { age: "3 anos", weightKg: 10 })).toEqual({});
    const refs = canineDiastolicReferences({ ...protocol, MV_E: "0,8", Onda_E: "0.47", IVRT: "85", TDI_a: "0.12" }, "Cão", { age: "3 anos", weightKg: 10 });
    expect(refs.Onda_E.kind).toBe("descriptive");
    expect(refs.TRIV.kind).toBe("descriptive");
    expect(refs.a_doppler.kind).toBe("descriptive");
    expect(echoDiastolicReferences({ Onda_E: "0.8", ...protocol }, "Felina", { age: "3 anos", weightKg: 10 }).Onda_E.kind).toBe("unconfirmed");
  });
});
