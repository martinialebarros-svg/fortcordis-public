import { describe, expect, it } from "vitest";

import { DEFAULT_AGENDA_SEMANAL, obterJornadaDia } from "./agenda-config";

describe("obterJornadaDia com data inexistente", () => {
  it("devolve dia fechado em vez de lancar excecao", () => {
    expect(() => obterJornadaDia("2026-13-45", DEFAULT_AGENDA_SEMANAL, [])).not.toThrow();
    expect(obterJornadaDia("2026-13-45", DEFAULT_AGENDA_SEMANAL, [])).toEqual({
      fechado: true,
      inicio: "00:00",
      fim: "00:00",
      motivo: "Data invalida",
    });
  });

  it("devolve dia fechado para texto que nao e data", () => {
    expect(obterJornadaDia("xyz", DEFAULT_AGENDA_SEMANAL, []).fechado).toBe(true);
  });

  it("mantem a jornada de uma data valida", () => {
    // 2026-03-02 e segunda-feira.
    const jornada = obterJornadaDia("2026-03-02", DEFAULT_AGENDA_SEMANAL, []);
    const segunda = DEFAULT_AGENDA_SEMANAL["1"];
    expect(jornada).toEqual({
      fechado: !segunda.ativo,
      inicio: segunda.inicio,
      fim: segunda.fim,
      motivo: segunda.ativo ? "" : "Agenda fechada",
    });
  });
});
