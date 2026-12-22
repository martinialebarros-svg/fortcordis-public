# Especificação

## Estrutura resultante

| Arquivo | Conteúdo |
| --- | --- |
| `frontend/app/atendimento/hooks/useAnexosAtendimento.ts` | Funções de anexos, de `mergeUploadedAnexo` a `excluirAnexo`: visualização (`resolvePreviewKind`, `closeAttachmentPreview`, zoom e arraste de imagem, `buildPdfPreviewUrl`), rascunhos de envio por exame (`clearExamUploadDraft`, `setExamUploadDraftFile`, `clearExamDropState`), envio (`uploadArquivoResultadoExame`, `uploadArquivosResultadoExame`, `cancelarUploadAnexo`, `uploadAnexoArquivo`, `uploadArquivosAnexoGeral`), `adicionarLinkAnexo`, `abrirAnexo` e `excluirAnexo`. `mergeUploadedAnexo`, `removerAnexoDoFormulario`, `normalizeApiPath`, `buildPendingExamUpload`, `resolveExamIdForUpload` e `buildUploadSignature` só são usadas dentro do hook e não são devolvidas. |
| `frontend/app/atendimento/page.tsx` | Chama `useAnexosAtendimento({ ... })` no ponto em que `mergeUploadedAnexo` era declarada e desestrutura só os nomes que ainda usa. |

As funções vinham de quatro trechos da página e entram no hook na mesma ordem;
o comentário solto "CONTINUIDADE POS-ALTA" entre dois deles fica na página. A
chamada fica antes de `useExamesFormularioAtendimento` (que recebe
`clearExamUploadDraft` e `clearExamDropState`) e de `useAdendosAtendimento`
(que recebe `uploadAnexoArquivo`). Todas as dependências do hook são
declaradas antes da chamada; o TypeScript recusaria qualquer uso durante a
renderização antes da declaração (TS2448), e a checagem passa.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| HA-01 | As linhas das funções no hook são cópias literais das que saíram da página, na mesma ordem. |
| HA-02 | `tsc --noEmit` e `eslint --max-warnings=0` passam. |
| HA-03 | A suíte Vitest passa inteira, sem alteração em nenhum teste. |
| HA-04 | `next build` conclui e gera `/atendimento`. |
| HA-05 | Com os dados do Stage, só leitura: num exame com PDF anexado, visualizar, trocar de página, mudar o zoom, voltar ao padrão e fechar; pedir a remoção do anexo e cancelar; escolher um arquivo para o exame e tentar enviar. Textos, campos, chamadas e capturas iguais aos da versão anterior, com o envio barrado no navegador. |
| HA-06 | Em Stage, depois do merge, os anexos do atendimento funcionam como antes. |
