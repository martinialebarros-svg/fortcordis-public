# Especificação

`isDateInputValida`, em `frontend/app/agenda/utilitarios.ts`, só aceita uma data
`AAAA-MM-DD` que existe no calendário: além do formato, a data que
`parseDateInput` monta precisa voltar ao mesmo texto por `toDateInput`
(mesmo ano, mês e dia). Uma `?data=` recusada é ignorada, e a Agenda abre no
dia de hoje, como já faz com uma `?data=` fora do formato.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| CA-01 | Com `?data=2026-13-45`, a Agenda abre sem erro, no dia de hoje: o campo de data mostra hoje, a busca `/agenda?` é feita com hoje e nunca com `2026-13-45`. |
| CA-02 | Com `?data=2026-02-30`, o mesmo: abre no dia de hoje, sem buscar `2026-02-30`. |
| CA-03 | O teste novo `frontend/app/agenda/page.data-invalida.test.tsx` falha sem a correção (reproduz o `TypeError` de `obterJornadaDia`) e passa com ela. |
| CA-04 | Uma `?data=` válida continua sendo aplicada: os testes existentes da Agenda que abrem com `?data=2099-05-25` passam. |
| CA-05 | `npx vitest run` e `npx tsc --noEmit` em `frontend/` passam. |
