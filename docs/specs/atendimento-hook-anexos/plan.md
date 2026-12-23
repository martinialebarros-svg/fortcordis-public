# Plano

1. Medir, com o grafo de dependências do corpo da página, as declarações de
   anexos e envio de arquivos e onde cada dependência é declarada.
2. Mover por script os quatro trechos (de `mergeUploadedAnexo` a
   `clearExamDropState`; `resolveExamIdForUpload` e os dois envios de
   resultado de exame; de `cancelarUploadAnexo` a `uploadAnexoArquivo`; de
   `uploadArquivosAnexoGeral` a `excluirAnexo`) para
   `hooks/useAnexosAtendimento.ts`, sem redigitar. Tipos dos parâmetros lidos
   do TypeScript na versão original da página.
3. Na página, chamar o hook no lugar do primeiro trecho, antes dos hooks que
   recebem funções dele, e devolver só os nomes que a página ainda usa.
4. Verificação: comparação textual das linhas movidas, `tsc`, lint, Vitest
   completo, `next build` e um roteiro com os dados do Stage num exame com PDF
   anexado (HA-05).
5. Stage: conferência depois do merge (HA-06).

## Rollback

Só organização de código no frontend. Basta reverter o merge.

## Próximos hooks

Painéis e exames personalizados do catálogo e, por último, rascunho e
autosave.
