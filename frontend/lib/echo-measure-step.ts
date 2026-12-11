/**
 * Ajuste por botões +/− das medidas do ecocardiograma.
 *
 * Aceita vírgula ou ponto como separador decimal e usa aritmética inteira na
 * escala digitada, para não perder casas nem introduzir erro de ponto
 * flutuante. Valores que não são um número decimal não negativo simples
 * (texto, sinais, notação científica, dois separadores) ficam inalterados:
 * o botão não deve sobrescrever o que o profissional digitou.
 */

const STEP_SCALE = 2; // passo de 0,01
const DECIMAL_PATTERN = /^(\d*)(?:([.,])(\d*))?$/;

export function stepEchoMeasurement(value: string, direction: 1 | -1): string {
  const raw = String(value ?? "").trim();
  if (raw === "") return direction > 0 ? "0,01" : value;

  const match = DECIMAL_PATTERN.exec(raw);
  if (!match) return value;
  const [, integerDigits, separator, fractionDigits = ""] = match;
  if (integerDigits === "" && fractionDigits === "") return value;

  const scale = Math.max(STEP_SCALE, fractionDigits.length);
  const units = Number(`${integerDigits || "0"}${fractionDigits.padEnd(scale, "0")}`);
  const step = 10 ** (scale - STEP_SCALE);
  const next = units + direction * step;
  if (!Number.isSafeInteger(units) || !Number.isSafeInteger(next) || next < 0) return value;

  const digits = String(next).padStart(scale + 1, "0");
  const outputSeparator = separator ?? ",";
  return `${digits.slice(0, -scale)}${outputSeparator}${digits.slice(-scale)}`;
}
