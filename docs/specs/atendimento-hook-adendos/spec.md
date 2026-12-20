# Especificação

## Estrutura resultante

| Arquivo | Conteúdo |
| --- | --- |
| `frontend/app/atendimento/hooks/useAdendosAtendimento.ts` | Estados `adendos`, `adendoFormAberto`, `adendoForm`, `criandoAdendo` e `exameDoAdendo`; ações `carregarAdendos`, `criarAdendo`, `anexarArquivoNoAdendo` e `abrirRegistroDeAdendo`. |
| `frontend/app/atendimento/page.tsx` | Chama `useAdendosAtendimento` com `selecionado`, `selecionadoRef`, `setErro`, `setSucesso`, `setWorkspacePainel`, `uploadAnexoArquivo` e `abrirAtendimento`, e desestrutura os mesmos nomes de antes. |

A chamada fica logo depois de `uploadAnexoArquivo`, que o hook recebe. Os usos
de adendos que aparecem antes no arquivo (`abrirAtendimento`, `novoAtendimento`,
`iniciarNovoAtendimentoPaciente`, `executarSaveAtendimento` e
`finalizarAtendimento`) estão dentro de funções que só rodam depois da
renderização. O TypeScript recusa qualquer uso durante a renderização antes da
declaração (TS2448), e a checagem passa.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| HA-01 | As linhas de estado e das quatro ações no hook são cópias literais das que saíram da página. |
| HA-02 | `tsc --noEmit` e `eslint --max-warnings=0` passam. |
| HA-03 | A suíte Vitest passa inteira, sem alteração em nenhum teste. |
| HA-04 | `next build` conclui e gera `/atendimento`. |
| HA-05 | Com os dados do Stage, só leitura: um atendimento concluído abre, mostra os adendos na aba Documentos e abre o formulário "Adicionar adendo", com capturas iguais às da versão anterior. |
| HA-06 | Em Stage, depois do merge, a aba Documentos de um atendimento concluído mostra os adendos e o formulário de adendo abre como antes. |
