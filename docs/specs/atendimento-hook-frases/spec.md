# Especificação

## Estrutura resultante

| Arquivo | Conteúdo |
| --- | --- |
| `frontend/app/atendimento/hooks/useFrasesClinicasAtendimento.ts` | Estados da biblioteca de frases (`clinicalPhrases`, `totalClinicalPhrases`, `buscaFrasesBiblioteca`, `frasesBibliotecaCarregadas`, `savingQuickPhrase`, `clinicalPhraseSearch`, `clinicalPhraseSectionFilter`, `clinicalPhraseForm`, `savingClinicalPhrase`, `showPhraseBank`), os três refs da busca, a lista filtrada `clinicalPhrasesFiltered` e as ações de carregar, buscar, carregar por seção, editar, salvar, ativar/desativar e salvar frase rápida. |
| `frontend/app/atendimento/page.tsx` | Chama `useFrasesClinicasAtendimento({ setErro, setSucesso })` e desestrutura só os nomes que ainda usa. |

A chamada fica onde estavam os primeiros estados de frases, no início do
componente, porque `clinicalFieldConfigs` usa `clinicalPhrases` durante a
renderização. O hook só recebe `setErro` e `setSucesso`, declarados antes. O
TypeScript recusaria qualquer uso durante a renderização antes da declaração
(TS2448), e a checagem passa.

As ações que eram `useCallback` continuam `useCallback`, com as mesmas
dependências. Elas passam a ser criadas mais cedo na renderização, o que não
muda o que fazem.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| HF-01 | As linhas de estado, refs, lista filtrada e ações no hook são cópias literais das que saíram da página, na mesma ordem. |
| HF-02 | `tsc --noEmit` e `eslint --max-warnings=0` passam. |
| HF-03 | A suíte Vitest passa inteira, sem alteração em nenhum teste. |
| HF-04 | `next build` conclui e gera `/atendimento`. |
| HF-05 | Com os dados do Stage, só leitura: o banco de frases em "Bibliotecas clínicas" lista as mesmas frases, a busca e o filtro por seção devolvem os mesmos resultados, e as capturas da página e das abas são iguais às da versão anterior. |
| HF-06 | Em Stage, depois do merge, o banco de frases abre, lista as frases e a busca funciona como antes. |
