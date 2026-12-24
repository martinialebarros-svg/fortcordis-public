# Especificação

## Estrutura resultante

| Arquivo | Conteúdo |
| --- | --- |
| `frontend/app/financeiro/hooks/useOrdensServicoFinanceiro.ts` | `handleEditarOS`, `fecharAjusteValorOS`, `abrirAjusteValorOS`, `confirmarAjusteValorOS`, `salvarEdicaoOS` e `handleExcluirOS`, todas devolvidas. Declara localmente o formato do formulário de edição que recebe da página. |
| `frontend/app/financeiro/page.tsx` | Chama `useOrdensServicoFinanceiro({ ... })` no ponto em que `salvarEdicaoOS` era declarada e desestrutura as seis funções. Deixa de importar `toMoneyInput`, que só as funções movidas usavam. |

A chamada fica depois de `recarregarOSComGrupoAberto`, que o hook recebe.
Nenhuma das seis funções é usada durante a renderização antes desse ponto; o
TypeScript recusaria o uso antes da declaração (TS2448), e a checagem passa.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| OR-01 | As linhas das funções no hook são cópias literais das que saíram da página, na mesma ordem. |
| OR-02 | `tsc --noEmit` e `eslint --max-warnings=0` passam, sem nome novo sem uso. |
| OR-03 | A suíte Vitest passa inteira, sem teste alterado. |
| OR-04 | `next build` conclui e gera `/financeiro`. |
| OR-05 | Com os dados do Stage, só leitura: abrir a edição de uma OS, alterar desconto e observações, salvar (barrado), fechar, salvar sem mudança; abrir o ajuste de valor, preencher valor e motivo, confirmar (barrado), fechar; excluir ou cancelar uma OS (barrado). Janelas, campos, botões, avisos, chamadas e pedidos barrados iguais aos da versão anterior. |
| OR-06 | Em Stage, depois do merge, as ações sobre a OS funcionam como antes. |
