# Especificação

## Estrutura resultante

| Arquivo | Conteúdo |
| --- | --- |
| `frontend/app/atendimento/hooks/useItensPrescricaoAtendimento.ts` | Ações `updatePrescricaoItem`, `aplicarCalculoNaDose`, `stripFormulaManipulada`, `aplicarSugestaoApresentacaoNaPrescricao`, `criarItemPrescricaoDoMedicamento`, `adicionarMedicamentoNaPrescricao`, `adicionarItemPrescricaoEmBranco`, `selecionarMedicamentoBuscaRapida`, `toggleFormulaManipuladaPrescricao`, `aplicarMedicamentoNaPrescricao`, `removerItemPrescricao`, `moverItemPrescricao` e `duplicarItemPrescricao`. `stripFormulaManipulada` e `criarItemPrescricaoDoMedicamento` só são usadas dentro do hook e não são devolvidas. |
| `frontend/app/atendimento/page.tsx` | Chama `useItensPrescricaoAtendimento({ ... })` no ponto em que `updatePrescricaoItem` era declarada e desestrutura só os nomes que ainda usa. |

A prévia em PDF da prescrição, que ficava entre dois desses blocos, continua
na página, no mesmo lugar. As ações só leem os estados da página quando são
executadas, depois da renderização. O TypeScript recusaria qualquer uso
durante a renderização antes da declaração (TS2448), e a checagem passa.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| HI-01 | As linhas das ações no hook são cópias literais das que saíram da página, na mesma ordem. |
| HI-02 | `tsc --noEmit` e `eslint --max-warnings=0` passam. |
| HI-03 | A suíte Vitest passa inteira, sem alteração em nenhum teste. |
| HI-04 | `next build` conclui e gera `/atendimento`. |
| HI-05 | Com os dados do Stage, só leitura: na aba Prescrição, adicionar item manual, duplicar, mover, marcar e desmarcar fórmula manipulada, remover e selecionar um medicamento da busca rápida produzem os mesmos textos, campos e capturas da versão anterior. |
| HI-06 | Em Stage, depois do merge, os itens da receita funcionam como antes. |
