# Plano

1. Medir, com o grafo de dependências do corpo da página, as declarações do
   catálogo e dos painéis de exames e onde cada dependência é declarada.
2. Mover por script o trecho contínuo de `carregarCustomPaineis` a
   `aplicarPainel` para `hooks/useCatalogoPaineisAtendimento.ts`, sem
   redigitar. Tipos dos parâmetros lidos do TypeScript na versão original da
   página.
3. Na página, chamar o hook logo depois de `useExamesFormularioAtendimento`,
   devolver só os nomes que a página ainda usa e retirar os imports que
   ficaram sem uso.
4. Verificação: comparação textual das linhas movidas, `tsc`, lint, Vitest
   completo, `next build` e um roteiro com os dados do Stage na aba de exames
   (HP-05).
5. Stage: conferência depois do merge (HP-06).

## Rollback

Só organização de código no frontend. Basta reverter o merge.

## Próximo hook

Por último, rascunho e autosave.
