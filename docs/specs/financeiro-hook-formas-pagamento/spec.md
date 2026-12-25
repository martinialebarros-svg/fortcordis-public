# Especificação

## Estrutura resultante

| Arquivo | Conteúdo |
| --- | --- |
| `frontend/app/financeiro/hooks/useFormasPagamentoFinanceiro.ts` | `cadastrarBandeiraRapido`, `cadastrarFormaPagamentoRapido`, `desativarFormaPagamento` e `editarTaxasFormaPagamento`, todas devolvidas. Recebe `carregarDados` e `bandeirasCartao`. |
| `frontend/app/financeiro/page.tsx` | Chama `useFormasPagamentoFinanceiro({ carregarDados, bandeirasCartao })` no lugar do trecho movido e desestrutura as quatro funções. |

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| FP-01 | As linhas das funções no hook são cópias literais das que saíram da página, na mesma ordem. |
| FP-02 | `tsc --noEmit` e `eslint --max-warnings=0` passam, sem nome novo sem uso e sem caminho absoluto de máquina nos tipos. |
| FP-03 | A suíte Vitest passa inteira, sem teste alterado. |
| FP-04 | `next build` conclui e gera `/financeiro`. |
| FP-05 | Com os dados do Stage, só leitura: cadastrar bandeira (barrado), cancelar o cadastro, cadastrar forma de pagamento (barrado), editar taxas (barrado), editar com taxa inválida, cancelar a edição e desativar uma forma (barrado). Perguntas do navegador, avisos, chamadas e pedidos barrados iguais aos da versão anterior. |
| FP-06 | Em Stage, depois do merge, os meios de pagamento funcionam como antes. |
