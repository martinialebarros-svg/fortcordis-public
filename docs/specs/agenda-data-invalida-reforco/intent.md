# Intenção

Continuação de `docs/specs/agenda-data-url-inexistente/` (PR #296), que
corrigiu `isDateInputValida` da tela `/agenda`. Duas brechas ficaram de fora:

1. A tela `/agenda/fullcalendar` tinha um `isDateInputValida` próprio,
   que monta `new Date("AAAA-MM-DDT00:00:00")`. Ele recusa o mês 13, mas
   aceita `?data=2026-02-30`: o navegador "rola" para 2 de março, e a tela
   abre num dia diferente do que está na URL.
2. `obterJornadaDia` (`frontend/lib/agenda-config.ts`) lança
   `TypeError: Cannot read properties of undefined (reading 'ativo')` quando
   recebe uma data inválida: `getDay()` dá `NaN` e o dia da semana não é
   encontrado. Foi esse erro que derrubou a Agenda no PR #296. Hoje a
   validação da URL barra essas datas, mas qualquer outro caminho que leve uma
   data inválida até essa função derruba a tela do mesmo jeito.

O objetivo é fechar as duas brechas: uma só validação de `?data=` nas duas
telas e `obterJornadaDia` sem lançar exceção.

## Fora do escopo

- Mudar o que acontece com datas válidas.
- Validar o formato de `dataIso` dentro de `obterJornadaDia` (por exemplo,
  recusar `2026-3-5`): poderia fechar dias que hoje abrem, se algum chamador
  passar a data sem zero à esquerda.

## Risco

Baixo. `obterJornadaDia` só muda no caso que hoje lança exceção. A tela
fullcalendar passa a recusar datas inexistentes que antes ela "rolava".
