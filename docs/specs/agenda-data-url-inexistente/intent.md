# Intenção

Abrir `/agenda?data=2026-13-45` (mês 13) derruba a tela inteira e mostra
"Não foi possível abrir esta tela". Datas válidas, `data=2026-02-30` e
`visao=xyz` abrem. O objetivo é que uma `?data=` que não existe no calendário
seja ignorada e a Agenda abra no dia de hoje, como já acontece com uma
`?data=` fora do formato.

## Causa

`isDateInputValida` (`frontend/app/agenda/utilitarios.ts`, usado por `frontend/app/agenda/page.tsx`) só conferia o formato
`AAAA-MM-DD` e se `parseDateInput` devolvia uma data válida. Como
`new Date(2026, 12, 45)` "rola" para 2027-02-14, `"2026-13-45"` passava, e o
efeito que lê `?data=` gravava esse texto em `filtroData`,
`filtroPeriodoInicio` e `filtroPeriodoFim`.

Na renderização seguinte, `obterJornadaDia` (`frontend/lib/agenda-config.ts`)
faz `new Date("2026-13-45T00:00:00")`, que é `Invalid Date`. `getDay()` devolve
`NaN`, a chave do dia da semana vira `"NaN"`, a configuração do dia fica
`undefined` e `cfg.ativo` lança
`TypeError: Cannot read properties of undefined (reading 'ativo')`, que
derruba o componente.

`2026-02-30` não derrubava a tela (o `Date` do navegador também "rola" para
2 de março), mas a Agenda carregava um dia diferente do que estava na URL.

## Fora do escopo

- Mudar `obterJornadaDia` ou `parseDateInput`.
- A validação da tela `frontend/app/agenda/fullcalendar/page.tsx`, que tem
  um `isDateInputValida` próprio.

## Risco

Baixo: só muda o que a Agenda aceita como `?data=` na URL. Datas que existem
continuam aceitas do mesmo jeito.
