# Plano

1. Escrever o teste deterministico (MutationObserver no atributo `disabled` do
   botao) e confirmar que ele falha no codigo atual.
2. Em `AndamentoOS`, trocar o reset do formulario por `useEffect` pelo ajuste de
   estado durante a renderizacao recomendado pelo React (guardar o item do
   formulario e reiniciar o estado quando o item recebido for outro). O descarte
   da chave de idempotencia continua no `useEffect`, porque e uma ref e so e lida
   no clique.
3. Rodar os testes da rotina fiscal repetidamente, inclusive em paralelo, mais a
   suite completa do frontend, TypeScript e ESLint.

## Reversao

Sem migracao nem mudanca de API. Reverter o commit restaura o comportamento
anterior.
