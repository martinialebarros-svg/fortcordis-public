import { describe, expect, it } from "vitest";
import { stepEchoMeasurement } from "./echo-measure-step";

describe("stepEchoMeasurement", () => {
  it("preserva a parte decimal digitada com vírgula", () => {
    expect(stepEchoMeasurement("12,34", 1)).toBe("12,35");
    expect(stepEchoMeasurement("12,34", -1)).toBe("12,33");
  });

  it("mantém o comportamento com ponto", () => {
    expect(stepEchoMeasurement("12.34", 1)).toBe("12.35");
    expect(stepEchoMeasurement("12.34", -1)).toBe("12.33");
  });

  it("não introduz erro de ponto flutuante", () => {
    expect(stepEchoMeasurement("0,29", 1)).toBe("0,30");
    expect(stepEchoMeasurement("1,10", -1)).toBe("1,09");
    expect(stepEchoMeasurement("9,99", 1)).toBe("10,00");
  });

  it("completa casas quando o valor tem menos de duas", () => {
    expect(stepEchoMeasurement("12", 1)).toBe("12,01");
    expect(stepEchoMeasurement("12,3", 1)).toBe("12,31");
    expect(stepEchoMeasurement("12,", -1)).toBe("11,99");
    expect(stepEchoMeasurement(",5", 1)).toBe("0,51");
  });

  it("não descarta precisão maior que duas casas", () => {
    expect(stepEchoMeasurement("12,345", 1)).toBe("12,355");
    expect(stepEchoMeasurement("0,005", -1)).toBe("0,005");
  });

  it("não fica negativo", () => {
    expect(stepEchoMeasurement("0,00", -1)).toBe("0,00");
    expect(stepEchoMeasurement("0", -1)).toBe("0");
    expect(stepEchoMeasurement("0,01", -1)).toBe("0,00");
  });

  it("trata vazio sem inventar valor ao diminuir", () => {
    expect(stepEchoMeasurement("", -1)).toBe("");
    expect(stepEchoMeasurement("   ", -1)).toBe("   ");
    expect(stepEchoMeasurement("", 1)).toBe("0,01");
  });

  it("não sobrescreve texto que não é número simples", () => {
    for (const value of ["abc", "12,3,4", "1.2,3", "-1", "1e3", "12 mm", ",", "."]) {
      expect(stepEchoMeasurement(value, 1)).toBe(value);
      expect(stepEchoMeasurement(value, -1)).toBe(value);
    }
  });

  it("recusa valores fora do inteiro seguro", () => {
    const huge = "9".repeat(20);
    expect(stepEchoMeasurement(huge, 1)).toBe(huge);
  });
});
