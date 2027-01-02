import { describe, expect, it } from "vitest";

import { isDateInputValida } from "./utilitarios";

// Usado por app/agenda/page.tsx e app/agenda/fullcalendar/page.tsx para ler ?data= da URL.
describe("isDateInputValida", () => {
  it.each(["2026-01-31", "2026-02-28", "2028-02-29", "2026-12-31"])("aceita %s", (valor) => {
    expect(isDateInputValida(valor)).toBe(true);
  });

  it.each(["2026-13-45", "2026-02-30", "2026-02-29", "2026-04-31", "2026-00-10", "2026-1-5", "xyz", "", null, undefined])(
    "recusa %s",
    (valor) => {
      expect(isDateInputValida(valor)).toBe(false);
    }
  );
});
