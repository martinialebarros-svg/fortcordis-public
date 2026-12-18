# Especificação

## Estrutura resultante

| Arquivo | Conteúdo |
| --- | --- |
| `frontend/app/atendimento/hooks/useDocumentosClinicosAtendimento.ts` | Estados dos modelos e do documento em edição (`documentTemplates`, `documentoTemplateSelecionado`, `documentoPdfDownload`, `documentoClinicoForm`, `documentoTemplateForm`, `showDocumentoTemplateEditor`, `salvandoDocumentoClinico`, `salvandoDocumentoTemplate`, `gerandoDocumentoPdfId`), os refs `documentosRequestRef` e `documentoClinicoEmVooRef`, o efeito que libera a URL do PDF baixado, e as ações de carregar, criar, salvar, baixar PDF, excluir e restaurar documentos e de editar, salvar e ativar/desativar modelos. |
| `frontend/app/atendimento/page.tsx` | Chama `useDocumentosClinicosAtendimento` com `selecionadoRef`, `formRef`, `lastPersistedSnapshotRef`, `setForm`, `setErro`, `setSucesso`, `setHistoricoEdicoesRevision`, `saveAtendimento` e `confirmarAcao`, e desestrutura só os nomes que ainda usa. |

A chamada fica onde as ações estavam, depois de `saveAtendimento` e
`confirmarAcao`, que o hook recebe. Os usos anteriores destes nomes na página
estão dentro de funções e efeitos que só rodam depois da renderização; o
TypeScript recusaria qualquer uso durante a renderização antes da declaração
(TS2448), e a checagem passa.

O efeito que libera a URL do PDF passa a ser registrado depois dos efeitos que
o antecediam na página. Ele só age na limpeza (`revokeObjectURL`) e não depende
de nenhum outro efeito, então a ordem não muda o comportamento.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| HD-01 | As linhas de estado, refs, efeito e ações no hook são cópias literais das que saíram da página, na mesma ordem. |
| HD-02 | `tsc --noEmit` e `eslint --max-warnings=0` passam. |
| HD-03 | A suíte Vitest passa inteira, sem alteração em nenhum teste. |
| HD-04 | `next build` conclui e gera `/atendimento`. |
| HD-05 | Com os dados do Stage, só leitura: a aba Documentos de um atendimento concluído mostra a lista de modelos carregada, abre o painel "Templates" e aplica um modelo selecionado, com capturas iguais às da versão anterior. |
| HD-06 | Em Stage, depois do merge, a aba Documentos carrega os modelos e o painel "Templates" abre como antes. |
