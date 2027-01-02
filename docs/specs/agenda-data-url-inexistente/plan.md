# Plano

1. Reproduzir em vitest: renderizar a Agenda com `?data=2026-13-45` e com
   `?data=2026-02-30` e registrar a exceção.
2. Em `isDateInputValida`, recusar a data quando `toDateInput(parseDateInput(value))`
   for diferente de `value`.
3. Manter o teste novo como regressão: abre no dia de hoje, sem buscar a data
   inexistente.
4. Rodar os testes da Agenda, a suíte do frontend e o `tsc`.

## Rollback

Reverter o merge. Volta a aceitar datas inexistentes na URL (e o travamento
com mês 13), sem efeito em dados.
