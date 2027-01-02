# Verificação

Base: `stage` em `3cdf4c6` (primeira versão sobre `f1e46a4`, antes da divisão da tela em `tipos.ts`/`utilitarios.ts`; as evidências abaixo foram refeitas sobre `3cdf4c6`).

| Critério | Status | Evidência |
| --- | --- | --- |
| CA-01 | aprovado localmente | Caso `data=2026-13-45` de `frontend/app/agenda/page.data-invalida.test.tsx`: abre sem erro, campo de data com hoje, busca `/agenda?` com hoje e nenhuma com `2026-13-45`. |
| CA-02 | aprovado localmente | Caso `data=2026-02-30` do mesmo arquivo, mesmas verificações. |
| CA-03 | aprovado localmente | Com a correção revertida, os 2 casos falham: `2026-13-45` com `TypeError: Cannot read properties of undefined (reading 'ativo')` em `obterJornadaDia` (`lib/agenda-config.ts:218`); `2026-02-30` porque a Agenda busca `2026-02-30`. Com a correção, os 2 passam. |
| CA-04 | aprovado localmente | `npx vitest run app/agenda/`: 10 arquivos, 48 testes aprovados, incluindo `page.feedback.test.tsx`, que abre com `?data=2099-05-25`. |
| CA-05 | aprovado localmente | `npx vitest run` em `frontend/`: 195 arquivos, 3.333 testes aprovados. `npx tsc --noEmit` sem erros. |

Não verificado: a tela no navegador (`next start` contra o Stage) depois da
correção; a cobertura é pelo teste em vitest.
