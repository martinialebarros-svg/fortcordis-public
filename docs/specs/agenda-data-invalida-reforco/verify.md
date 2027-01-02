# Verificação

Base: `stage` em `7f84a11`.

| Critério | Status | Evidência |
| --- | --- | --- |
| CA-01 | aprovado localmente | `frontend/app/agenda/utilitarios.data-valida.test.ts`: 14 casos aprovados. O validador antigo da fullcalendar, reproduzido em `node`, aceitava `2026-02-30` e recusava `2026-13-45`. |
| CA-02 | aprovado localmente | `frontend/app/agenda/fullcalendar/page.tsx` importa `isDateInputValida` de `../utilitarios` e não define outro; `tsc` sem erros. |
| CA-03 | aprovado localmente | `frontend/lib/agenda-config.data-invalida.test.ts`: com a correção, os 2 casos passam; com `lib/agenda-config.ts` revertido, os 2 falham. |
| CA-04 | aprovado localmente | Caso "mantem a jornada de uma data valida" do mesmo arquivo (segunda-feira, 2026-03-02). |
| CA-05 | aprovado localmente | `npx vitest run` em `frontend/`: 197 arquivos, 3.350 testes aprovados. `npx tsc --noEmit` sem erros. |

Não verificado: a tela fullcalendar no navegador com `?data=2026-02-30`;
a cobertura é pelo teste unitário do validador que ela passou a usar.
