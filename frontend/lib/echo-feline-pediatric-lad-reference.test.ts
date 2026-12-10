import { describe, expect, it } from "vitest";
import { felinePediatricReference, FELINE_PEDIATRIC_PROTOCOL } from "./echo-feline-pediatric-reference";

const methods = { Pediatria_protocolo: FELINE_PEDIATRIC_PROTOCOL, AE_diametro_metodo: "2d_eixo_longo_fim_sistole" };
const reference = (age: unknown = "3 meses", weight: unknown = 1.3, m = methods) => felinePediatricReference("Felina", weight, age, m)!;

describe("LAD pediátrico da Tabela suplementar 1", () => {
  it("converte RI0,65–1,14cm para6,5–11,4mm, sem usar extremos ou IC90", () => {
    const range = reference().ranges.AE_diametro_max;
    expect(range).toMatchObject({ status: "descriptive", lower: 6.5, upper: 11.4, unit: "mm", statistic: "published_cohort_reference_interval" });
    expect(range.text).toBe("6,50–11,40 mm (coorte pediátrica)");
    expect(reference().ranges).not.toHaveProperty("AE_diametro_min");
    expect(reference().ranges.Atrio_esquerdo.lower).toBeNull();
  });
  it("exige vista e fase atriais próprias e protocolo, independentemente da técnica VE", () => {
    for (const AE_diametro_metodo of ["", "outro", "2d_eixo_curto_diastole_inicial"]) {
      expect(reference("3 meses", 1.3, { ...methods, AE_diametro_metodo }).ranges.AE_diametro_max).toMatchObject({ status: "requires_method", lower: null, upper: null });
    }
    expect(reference("3 meses", 1.3, { ...methods, Pediatria_protocolo: "outro" }).ranges.AE_diametro_max.lower).toBeNull();
    for (const VE_tecnica_relatorio of ["modo_m", "2d", ""]) {
      expect(felinePediatricReference("Felina", 1.3, "3 meses", { ...methods, VE_tecnica_relatorio })!.ranges.AE_diametro_max.lower).toBe(6.5);
    }
  });
  it("preserva os limites etários, a exigência de peso e a ausência de extrapolação", () => {
    for (const age of ["6 semanas", "16 semanas"]) expect(reference(age).ranges.AE_diametro_max.lower).toBe(6.5);
    // After 16 weeks the adult-approximation carrier has no LAD range at all.
    for (const age of ["5 semanas", "17 semanas", "1–2 meses", "filhote"]) expect(reference(age).ranges.AE_diametro_max?.lower ?? null).toBeNull();
    for (const weight of [0, -1, NaN, Infinity]) expect(reference("3 meses", weight).ranges.AE_diametro_max.lower).toBeNull();
    expect(felinePediatricReference("Felina", 4, "2 anos", methods)).toBeUndefined();
    expect(felinePediatricReference("Canina", 1.3, "3 meses", methods)).toBeUndefined();
  });
});
