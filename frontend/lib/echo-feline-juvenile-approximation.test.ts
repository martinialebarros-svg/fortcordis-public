import { describe, expect, it } from "vitest";
import { felinePediatricReference, isFelineJuvenileApproximationAge } from "./echo-feline-pediatric-reference";

const methods = { VE_tecnica_relatorio: "modo_m", AE_Ao_metodo: "2d_eixo_curto_diastole_inicial" };
// Independent transcription of Häggström et al. 2016, corrected Table 3 (mm).
const TABLE_3: Record<number, Record<string, [number, number]>> = {
  2: { DIVEd: [10.2, 16], DIVES: [4.6, 10.5], SIVd: [2.5, 4.3], SIVs: [3.7, 7.2], PLVEd: [2.4, 4.1], PLVES: [3.9, 7.1],
    DeltaD_FS: [28, 62], Atrio_esquerdo: [6.3, 11.2], Aorta: [6, 9.5], AE_Ao: [0.85, 1.4] },
  3.5: { DIVEd: [11.9, 18.5], DIVES: [5.3, 12.2], SIVd: [2.8, 4.9], SIVs: [4.2, 8.2], PLVEd: [2.7, 4.7], PLVES: [4.5, 8.2],
    DeltaD_FS: [28, 62], Atrio_esquerdo: [7.6, 13.4], Aorta: [7, 11.1], AE_Ao: [0.87, 1.42] },
};

describe("aproximação por adultos para gatos de 4 a 11 meses", () => {
  it("reproduz a Tabela 3 corrigida nos pesos tabulados, como o backend", () => {
    for (const [weight, table] of Object.entries(TABLE_3)) {
      const reference = felinePediatricReference("Felina", Number(weight), "7 meses", methods)!;
      expect(reference.kind).toBe("adult_weight_approximation");
      expect(Object.keys(reference.ranges).sort()).toEqual(Object.keys(table).sort());
      for (const [key, [lower, upper]] of Object.entries(table)) {
        expect(reference.ranges[key]).toMatchObject({ lower, upper, status: "descriptive", statistic: "approximate_adult_prediction_interval" });
      }
    }
    expect(felinePediatricReference("Felina", 3.5, "4 meses", methods)!.ranges.DIVEd.text).toBe("11,90–18,50 mm (aproximação por adultos)");
  });

  it("interpola entre linhas e recusa peso, idade e técnica incompatíveis", () => {
    const mid = felinePediatricReference("Felina", 2.75, "7 meses", methods)!.ranges;
    expect([mid.DIVEd.lower, mid.DIVEd.upper]).toEqual([11.15, 17.4]);
    expect([mid.AE_Ao.lower, mid.AE_Ao.upper]).toEqual([0.86, 1.42]);
    for (const weight of [1.99, 3.51, 0, NaN]) {
      const ranges = felinePediatricReference("Felina", weight, "7 meses", methods)!.ranges;
      expect(Object.values(ranges).every((range) => range.status === "unavailable" && range.lower === null)).toBe(true);
    }
    const twoD = felinePediatricReference("Felina", 3, "7 meses", { VE_tecnica_relatorio: "2d" })!.ranges;
    expect(Object.values(twoD).every((range) => range.status === "requires_method")).toBe(true);
    for (const weeks of [17, 4 * 30.4375 / 7, 51]) expect(isFelineJuvenileApproximationAge(weeks)).toBe(true);
    for (const weeks of [16, 52.2, null]) expect(isFelineJuvenileApproximationAge(weeks)).toBe(false);
    expect(felinePediatricReference("Felina", 3, "1 ano", methods)).toBeUndefined();
    expect(felinePediatricReference("Felina", 3, "3 meses", methods)?.kind).toBeUndefined();
  });
});
