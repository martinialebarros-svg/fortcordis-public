# Especificação

## Estrutura resultante

| Arquivo | Conteúdo |
| --- | --- |
| `frontend/app/financeiro/hooks/useRecebimentoOS.ts` | `atualizarLinhaPagamentoOS`, `adicionarLinhaPagamentoOS`, `removerLinhaPagamentoOS`, `handlePagarOS`, `abrirRecebimentoLoteOS`, `confirmarRecebimentoOS`, `confirmarRecebimentoLoteOS`, `abrirDesfazerRecebimentoOS`, `fecharDesfazerRecebimentoOS` e `confirmarDesfazerRecebimentoOS`, todas devolvidas. Declara localmente o formato dos resumos de pagamento que recebe da página. |
| `frontend/app/financeiro/page.tsx` | Chama `useRecebimentoOS({ ... })` no ponto em que `confirmarRecebimentoOS` era declarada e desestrutura as dez funções. Deixa de importar `gerarPagamentoId`, `gerarRecebimentoId`, `hojeLocalISO` e `extractApiErrorMessageSync`, que só as funções movidas usavam. |

As funções vêm de quatro trechos da página. A chamada fica no lugar do último,
porque o hook recebe `validarSelecao` e `recarregarOSComGrupoAberto`, declaradas
entre eles. Nenhuma das dez funções é usada durante a renderização antes desse
ponto; o TypeScript recusaria o uso antes da declaração (TS2448), e a checagem
passa.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| RE-01 | As linhas das funções no hook são cópias literais das que saíram da página, na mesma ordem. |
| RE-02 | `tsc --noEmit` e `eslint --max-warnings=0` passam, sem nome novo sem uso. |
| RE-03 | A suíte Vitest passa inteira, sem teste alterado. |
| RE-04 | `next build` conclui e gera `/financeiro`. |
| RE-05 | Com os dados do Stage, só leitura: abrir o recebimento de uma OS, adicionar, alterar e remover linha de pagamento, confirmar (barrado), recebimento em lote com duas OS, confirmar (barrado), abrir e confirmar o desfazer (barrado). Janelas, campos, botões, avisos, chamadas e pedidos barrados iguais aos da versão anterior. |
| RE-06 | Em Stage, depois do merge, o recebimento funciona como antes. |
