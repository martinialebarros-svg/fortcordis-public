# Especificação

## Estrutura resultante

| Arquivo | Conteúdo |
| --- | --- |
| `frontend/app/atendimento/hooks/useExamesFormularioAtendimento.ts` | Ações `expandirApenasPrimeiroExame`, `mergeExamesNoFormulario`, `removerExame`, `aplicarExameAtualizado`, `atualizarExame`, `adicionarExameDoCatalogo`, `aplicarPainelExames`, `expandirTodosExames`, `colapsarTodosExames` e `removerExamesVazios`. `expandirApenasPrimeiroExame` só é usada dentro do hook e não é devolvida. |
| `frontend/app/atendimento/page.tsx` | Chama `useExamesFormularioAtendimento({ ... })` logo depois de `clearExamDropState` e desestrutura só os nomes que ainda usa. |

As ações vinham de cinco trechos separados da página e entram no hook na mesma
ordem. Funções da página declaradas antes da chamada (`aplicarPainel`,
`alternarLiberacaoExameNoPortal`) usam `mergeExamesNoFormulario` e
`aplicarExameAtualizado` só quando são executadas, depois da renderização. O
TypeScript recusaria qualquer uso durante a renderização antes da declaração
(TS2448), e a checagem passa.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| HE-01 | As linhas das ações no hook são cópias literais das que saíram da página, na mesma ordem. |
| HE-02 | `tsc --noEmit` e `eslint --max-warnings=0` passam. |
| HE-03 | A suíte Vitest passa inteira, sem alteração em nenhum teste. |
| HE-04 | `next build` conclui e gera `/atendimento`. |
| HE-05 | Com os dados do Stage, só leitura: na aba de exames, recolher e expandir todos, buscar e adicionar do catálogo, aplicar um painel, editar a observação, remover vazios, remover um exame novo e excluir um exame salvo produzem os mesmos textos, campos e capturas da versão anterior. |
| HE-06 | Em Stage, depois do merge, os exames do atendimento funcionam como antes. |
