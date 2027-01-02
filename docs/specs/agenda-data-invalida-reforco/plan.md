# Plano

1. Na tela fullcalendar, apagar o `isDateInputValida` local e importar o de
   `../utilitarios`, que o PR #296 já corrigiu.
2. Em `obterJornadaDia`, devolver dia fechado ("Data invalida") quando a
   configuração do dia da semana não for encontrada.
3. Testes unitários: `utilitarios.data-valida.test.ts` para o validador e
   `lib/agenda-config.data-invalida.test.ts` para `obterJornadaDia`.
4. Rodar a suíte do frontend e o `tsc`.

## Rollback

Reverter o merge. Volta o validador próprio da fullcalendar e a exceção em
`obterJornadaDia`, sem efeito em dados.
