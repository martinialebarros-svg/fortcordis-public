# Especificação

## Estrutura resultante

| Arquivo | Conteúdo |
| --- | --- |
| `frontend/app/atendimento/hooks/useCatalogoPaineisAtendimento.ts` | Funções de `carregarCustomPaineis` a `aplicarPainel`: `carregarCustomPaineis`, `salvarCatalogoExameCustomizado`, `excluirCatalogoExameCustomizado`, `salvarPainelExame`, `excluirPainelExame`, `editarPainelExame` e `aplicarPainel`. `atualizarExameCatalogoNosPaineis` só é usada dentro do hook e não é devolvida. |
| `frontend/app/atendimento/page.tsx` | Chama `useCatalogoPaineisAtendimento({ ... })` logo depois de `useExamesFormularioAtendimento` e desestrutura os nomes que ainda usa. Deixa de importar `upsertCatalogoExame`, `removeCatalogoExame` e o tipo `CatalogoExameCustomPayload`, que só as funções movidas usavam. |

A chamada fica depois de `useExamesFormularioAtendimento` porque recebe
`mergeExamesNoFormulario`, que esse hook devolve. `carregarCustomPaineis` é
usada antes, no texto da página, só dentro de um efeito, que roda depois da
renderização. As demais dependências são declaradas antes da chamada; o
TypeScript recusaria qualquer uso durante a renderização antes da declaração
(TS2448), e a checagem passa.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| HP-01 | As linhas das funções no hook são cópias literais das que saíram da página, na mesma ordem. |
| HP-02 | `tsc --noEmit` e `eslint --max-warnings=0` passam. |
| HP-03 | A suíte Vitest passa inteira, sem alteração em nenhum teste. |
| HP-04 | `next build` conclui e gera `/atendimento`. |
| HP-05 | Com os dados do Stage, só leitura: aplicar um painel personalizado; abrir a gestão de painéis; editar um painel e tentar salvar; pedir a exclusão e cancelar; criar painel sem nome e com nome; abrir o cadastro de exame novo no catálogo, preenchê-lo e tentar adicionar. Textos, campos, chamadas e capturas iguais aos da versão anterior, com as gravações barradas no navegador. |
| HP-06 | Em Stage, depois do merge, o catálogo e os painéis de exames funcionam como antes. |
