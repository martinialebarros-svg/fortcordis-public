# Especificação

## Estrutura resultante

| Arquivo | Conteúdo |
| --- | --- |
| `frontend/app/atendimento/hooks/useBibliotecaMedicamentosAtendimento.ts` | Estados da biblioteca (`medicamentos`, `totalMedicamentos`, `buscaMedicamentosBiblioteca`, `medicamentosBibliotecaCarregados`, `showMedicationBank`, `medBusca`, `medForm`), os dois refs da busca, o índice de busca aproximada `medicamentosFuse` e as ações de carregar, buscar, carregar mais, limpar o formulário, editar, duplicar manipulado, desativar, salvar e atualizar a busca da biblioteca. |
| `frontend/app/atendimento/page.tsx` | Chama `useBibliotecaMedicamentosAtendimento({ FuseLib, setErro, setSucesso, setWorkspacePainel })` e desestrutura só os nomes que ainda usa. |

A chamada fica onde estavam os primeiros estados de medicamentos, no início do
componente, porque `medFiltrados`, a busca rápida da receita e os cálculos da
prescrição usam a lista de medicamentos durante a renderização. Os quatro
parâmetros são declarados antes. O TypeScript recusaria qualquer uso durante a
renderização antes da declaração (TS2448), e a checagem passa.

As ações que eram `useCallback` e o `useMemo` de `medicamentosFuse` continuam
iguais, com as mesmas dependências. Eles passam a ser criados mais cedo na
renderização, o que não muda o que fazem.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| HM-01 | As linhas de estado, refs, índice de busca e ações no hook são cópias literais das que saíram da página, na mesma ordem. |
| HM-02 | `tsc --noEmit` e `eslint --max-warnings=0` passam. |
| HM-03 | A suíte Vitest passa inteira, sem alteração em nenhum teste. |
| HM-04 | `next build` conclui e gera `/atendimento`. |
| HM-05 | Com os dados do Stage, só leitura: o banco de medicamentos em "Bibliotecas clínicas" mostra a mesma lista, as buscas devolvem os mesmos resultados, e as capturas da página e das abas, incluindo Prescrição, são iguais às da versão anterior. |
| HM-06 | Em Stage, depois do merge, o banco de medicamentos abre, lista os medicamentos e a busca funciona como antes. |
