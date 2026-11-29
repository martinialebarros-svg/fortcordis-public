import { describe, expect, it } from "vitest";
import { felineSupplementalReferences } from "./echo-feline-supplemental-reference";

const measured = { TAPSE: "9", MAPSE: "5", Fracao_encurtamento_AE: "29",
  TAPSE_metodo: "felino_modo_m_anatomico_apical", MAPSE_metodo: "felino_modo_m_anatomico_apical_lateral",
  AE_funcao_metodo: "felino_modo_m_eixo_curto" };
const adult = { age: "5 anos", weightKg: 4.3 };

describe("dados complementares felinos vinculados à fonte", () => {
  it("transcreve apenas média e DP dos controles, sem limites individuais", () => {
    const result = felineSupplementalReferences(measured, "Gato", adult);
    expect(result.TAPSE).toMatchObject({ text: "9,02 ± 2,18 mm", doi: "10.1111/jvim.14697" });
    expect(result.MAPSE.text).toBe("5,89 ± 0,65 mm");
    expect(result.Fracao_encurtamento_AE).toMatchObject({ text: "29,4 ± 4,5 %", doi: "10.1016/j.jvc.2024.08.002" });
    for (const ref of Object.values(result)) {
      expect(ref).toMatchObject({ kind: "descriptive", statistic: "mean_sd" });
      expect(ref).not.toHaveProperty("min");
      expect(ref).not.toHaveProperty("max");
      expect(ref.note).toContain("não é intervalo individual");
      expect(ref.note).toContain("Sedação não especificada");
    }
  });
  it("distingue localização do MAPSE e técnica atrial sem reutilizar o comparador anterior", () => {
    const result = felineSupplementalReferences({ ...measured, MAPSE_metodo: "felino_modo_m_anatomico_apical_septal", AE_funcao_metodo: "felino_2d_eixo_longo" }, "Felina", adult);
    expect(result.MAPSE.text).toBe("5,22 ± 0,59 mm");
    expect(result.Fracao_encurtamento_AE.text).toBe("29,4 ± 5,5 %");
    const missing = felineSupplementalReferences({ ...measured, MAPSE_metodo: "outro", AE_funcao_metodo: "" }, "Felina", adult);
    for (const key of ["MAPSE", "Fracao_encurtamento_AE"]) expect(missing[key]).toMatchObject({ kind: "unconfirmed", text: "—", doi: "", bibliography: "" });
    expect(missing.TAPSE.kind).toBe("descriptive");
  });
  it.each(["3 meses", "11 meses", "filhote", "adulto", "1–2 anos", "−5 anos", "5", undefined])("não extrapola a idade não confirmada ou juvenil %s", (age) => {
    for (const ref of Object.values(felineSupplementalReferences(measured, "Felina", { ...adult, age }))) {
      expect(ref).toMatchObject({ kind: "unconfirmed", text: "—", source: "" });
    }
  });
  it("usa limite conservador adulto sem transformar o IIQ etário em domínio", () => {
    for (const age of ["12 meses", "16 anos"]) {
      expect(felineSupplementalReferences(measured, "Felina", { ...adult, age }).TAPSE.kind).toBe("descriptive");
    }
  });
  it("honra domínio de peso recomendado por Spalla, não o IIQ de Machado", () => {
    for (const weightKg of [3.7, 5.2]) expect(felineSupplementalReferences(measured, "Felina", { ...adult, weightKg }).TAPSE.kind).toBe("descriptive");
    for (const weightKg of [3.69, 5.21, 8]) {
      const result = felineSupplementalReferences(measured, "Felina", { ...adult, weightKg });
      expect(result.TAPSE.kind).toBe("unconfirmed");
      expect(result.MAPSE.kind).toBe("unconfirmed");
      expect(result.Fracao_encurtamento_AE.kind).toBe("descriptive");
    }
    for (const weightKg of [0, -1, NaN, Infinity, undefined, "4kg", "0x4"]) {
      for (const ref of Object.values(felineSupplementalReferences(measured, "Felina", { ...adult, weightKg }))) expect(ref.kind).toBe("unconfirmed");
    }
  });
  it("não interpreta entrada ausente/malformada como número nem altera dados", () => {
    const original = structuredClone(measured);
    expect(felineSupplementalReferences(measured, "Canina", adult)).toEqual({});
    for (const value of ["", " ", "9mm", "9.0.1", "0x9", "NaN", "Infinity", "-1", "1e2"]) {
      expect(felineSupplementalReferences({ TAPSE: value }, "Felina", adult)).toEqual({});
    }
    expect(felineSupplementalReferences({ ...measured, TAPSE: "0" }, "Felina", adult).TAPSE.kind).toBe("descriptive");
    expect(measured).toEqual(original);
  });
  it("LAD adulto é mediana e IIQ, sem substituir o intervalo pediátrico", () => {
    const lad = { AE_diametro_max: "15", AE_diametro_metodo: "2d_eixo_longo_fim_sistole" };
    const ref = felineSupplementalReferences(lad, "Felina", adult).AE_diametro_max;
    expect(ref).toMatchObject({ text: "Mediana 14,8 mm (IIQ 13,6–15,6 mm)", statistic: "median_iqr", kind: "descriptive", doi: "10.1016/j.jvc.2024.08.002" });
    expect(ref).not.toHaveProperty("min");
    expect(ref).not.toHaveProperty("max");
    expect(ref.note).toContain("Mediana e intervalo interquartil");
    expect(felineSupplementalReferences({ ...lad, AE_diametro_metodo: "outro" }, "Felina", adult).AE_diametro_max.kind).toBe("unconfirmed");
    for (const age of ["3 meses", "8 meses", "1–2 meses", "filhote"]) {
      expect(felineSupplementalReferences(lad, "Felina", { ...adult, age })).not.toHaveProperty("AE_diametro_max");
    }
    expect(felineSupplementalReferences({ ...lad, AE_diametro_min: "10" }, "Felina", adult)).not.toHaveProperty("AE_diametro_min");
  });
  it("bloqueia FSAE dos mesmos diâmetros quando as confirmações M e 2D conflitam", () => {
    const mixed = { ...measured, AE_diametro_max: "18", AE_diametro_min: "13.5", AE_diametro_metodo: "2d_eixo_longo_fim_sistole" };
    const refs = felineSupplementalReferences(mixed, "Felina", adult);
    expect(refs.Fracao_encurtamento_AE).toMatchObject({ kind: "unconfirmed", text: "—", source: "" });
    expect(refs.Fracao_encurtamento_AE.note).toContain("em conflito");
    expect(refs.AE_diametro_max.kind).toBe("descriptive");
    expect(felineSupplementalReferences({ ...mixed, AE_funcao_metodo: "felino_2d_eixo_longo" }, "Felina", adult).Fracao_encurtamento_AE.text).toBe("29,4 ± 5,5 %");
    expect(felineSupplementalReferences({ ...mixed, AE_diametro_min: "" }, "Felina", adult).Fracao_encurtamento_AE.text).toBe("29,4 ± 4,5 %");
  });
});
