# Especificação

## Estrutura resultante

| Arquivo | Conteúdo |
| --- | --- |
| `frontend/app/atendimento/hooks/useReceitasAtendimento.ts` | Estados `receitas`, `criandoReceita` e `selecionandoReceita`, o ref `trocaReceitaEmVooRef` e as ações `aplicarReceitaNoFormulario`, `podeTrocarReceita`, `salvarAntesDeTrocarReceita`, `editorDeReceitaSincronizado`, `selecionarReceita` e `criarReceitaComplementar`. As três primeiras ações só são usadas dentro do hook e não são devolvidas. |
| `frontend/app/atendimento/page.tsx` | Chama `useReceitasAtendimento({ ... })` logo depois de `saveAtendimento`, com os setters, refs e ações de que as receitas dependem, e desestrutura só os nomes que ainda usa. |

A chamada fica depois de `saveAtendimento` (a última dependência declarada) e
antes do efeito de autosave, que lê `criandoReceita` e `selecionandoReceita` na
lista de dependências. As funções da página que usam `receitas` ou
`setReceitas` (abrir, criar, salvar e finalizar atendimento) só o fazem quando
são executadas, depois da renderização. O TypeScript recusaria qualquer uso
durante a renderização antes da declaração (TS2448), e a checagem passa.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| HR-01 | As linhas de estado, ref e ações no hook são cópias literais das que saíram da página, na mesma ordem. |
| HR-02 | `tsc --noEmit` e `eslint --max-warnings=0` passam. |
| HR-03 | A suíte Vitest passa inteira, sem alteração em nenhum teste. |
| HR-04 | `next build` conclui e gera `/atendimento`. |
| HR-05 | Com os dados do Stage, só leitura: abrir um atendimento com mais de uma receita, trocar entre elas e ver a aba Prescrição produzem os mesmos textos, campos e capturas da versão anterior. |
| HR-06 | Em Stage, depois do merge, as receitas do atendimento funcionam como antes. |
