# Especificação

- `frontend/app/agenda/fullcalendar/page.tsx` deixa de ter um
  `isDateInputValida` próprio e usa o de `frontend/app/agenda/utilitarios.ts`,
  que só aceita datas `AAAA-MM-DD` que existem no calendário.
- `obterJornadaDia` (`frontend/lib/agenda-config.ts`), quando não acha a
  configuração do dia da semana (data inválida), devolve
  `{ fechado: true, inicio: "00:00", fim: "00:00", motivo: "Data invalida" }`
  em vez de lançar exceção. Datas válidas seguem o caminho de antes.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| CA-01 | `isDateInputValida` aceita `2026-01-31`, `2026-02-28`, `2028-02-29`, `2026-12-31` e recusa `2026-13-45`, `2026-02-30`, `2026-02-29`, `2026-04-31`, `2026-00-10`, `2026-1-5`, `xyz`, vazio, `null` e `undefined` (`frontend/app/agenda/utilitarios.data-valida.test.ts`). |
| CA-02 | A tela fullcalendar não define mais validador próprio e importa `isDateInputValida` de `../utilitarios`. |
| CA-03 | `obterJornadaDia("2026-13-45", ...)` e `obterJornadaDia("xyz", ...)` não lançam exceção e devolvem dia fechado com motivo "Data invalida" (`frontend/lib/agenda-config.data-invalida.test.ts`). Sem a correção, esses casos falham com o `TypeError`. |
| CA-04 | `obterJornadaDia` de uma data válida devolve a mesma jornada de antes. |
| CA-05 | `npx vitest run` e `npx tsc --noEmit` em `frontend/` passam. |
