# Especificação

## Estrutura resultante

| Arquivo | Conteúdo |
| --- | --- |
| `frontend/app/atendimento/hooks/useSalvamentoAtendimento.ts` | `mesclarFormularioAposSalvar`, `executarSaveAtendimento` e `saveAtendimento`. Só `saveAtendimento` é devolvida; as outras duas são usadas apenas dentro do hook. |
| `frontend/app/atendimento/page.tsx` | Chama `useSalvamentoAtendimento({ ... })` no ponto em que `mesclarFormularioAposSalvar` era declarada, antes de `useReceitasAtendimento`, e desestrutura `saveAtendimento`. Deixa de importar `buildAtendimentoPayload`, `mergeAutoSavedFormState` e `reconcileExamsDuringSave`, que só as funções movidas usavam. |
| `frontend/app/atendimento/atendimento-context-races.test.ts` | O harness procura cada função por nome em `page.tsx` e em `hooks/useSalvamentoAtendimento.ts`. Nenhum caso de teste nem verificação muda. |

`setReceitas` e `setAdendos` são devolvidos por `useReceitasAtendimento` e
`useAdendosAtendimento`, chamados depois deste hook porque dependem de
`saveAtendimento`. A página os passa como `(valor) => setReceitas(valor)` e
`(valor) => setAdendos(valor)`: a função só lê o setter quando é chamada, ao
fim de um salvamento, depois da renderização, como o código fazia quando
estava na página. Setters de `useState` são estáveis, então o efeito é o mesmo.
As demais dependências são declaradas antes da chamada; o TypeScript recusaria
qualquer uso durante a renderização antes da declaração (TS2448), e a checagem
passa.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| HS-01 | As linhas das funções no hook são cópias literais das que saíram da página, na mesma ordem. |
| HS-02 | `tsc --noEmit` e `eslint --max-warnings=0` passam. |
| HS-03 | A suíte Vitest passa inteira. O único teste alterado é o harness de `atendimento-context-races.test.ts`, que passa a procurar as funções também no hook, e uma falha proposital na fila de salvamento do hook o faz reprovar. |
| HS-04 | `next build` conclui e gera `/atendimento`. |
| HS-05 | Com os dados do Stage, só leitura: editar um campo, esperar o autosave, salvar manualmente, editar de novo e salvar. Selo do autosave, botão, mensagens, chamadas, rascunho local e capturas iguais aos da versão anterior, com as gravações barradas no navegador. |
| HS-06 | Em Stage, depois do merge, o salvamento manual e o automático funcionam como antes. |
