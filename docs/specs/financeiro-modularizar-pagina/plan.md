# Plano

1. **Partes sem estado.** Mover tipos, constantes, funções puras e o
   `ReciboPdfPreview` para arquivos próprios. Conferir com `tsc`, lint e os
   testes do Financeiro. Commit separado.
2. **Blocos visuais.** Para cada aba e janela, um script baseado no compilador
   do TypeScript lista os valores da página usados no bloco, com o tipo
   declarado de cada um. Esses valores viram as props do componente. O JSX é
   copiado sem edição. Na página, o bloco é trocado por `<Componente ... />`
   sob a mesma condição de antes.
3. **Verificação.** Comparação textual de cada componente com o bloco original,
   `tsc`, lint, suíte Vitest completa, testes nativos do Node e `next build`.
4. **Stage.** Conferência manual das abas e janelas (FM-06) antes da promoção.

## Rollback

A mudança é só de organização de arquivos no frontend, sem migração nem API.
Para voltar, basta reverter o merge.

## Próximas etapas (fora desta entrega)

- Extrair o cabeçalho, os cards de resumo e os filtros.
- Agrupar estado e handlers por assunto em hooks (`useRecebimentoOS`,
  `useCompartilhamentoRecibo`...), reduzindo as props.
