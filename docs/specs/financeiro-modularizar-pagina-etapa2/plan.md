# Plano

1. Um script baseado no compilador do TypeScript recorta cada bloco por número
   de linha, lista os valores da página usados nele com o tipo declarado de
   cada um, gera o componente com essas props e troca o bloco na página por
   `<Componente ... />`. Os imports de cada componente são os mesmos que o
   bloco usava na página.
2. Remover de `page.tsx` os imports que deixaram de ser usados.
3. Verificação: comparação textual de cada componente com o bloco original,
   `tsc`, lint, suíte Vitest completa e `next build`.
4. Comparação visual com os dados do Stage, por repassador somente leitura,
   entre o build anterior e o novo.
5. Stage: conferência da tela depois do merge (FM2-06), antes da promoção.

## Rollback

Só organização de arquivos no frontend, sem migração nem API. Basta reverter o
merge.

## Próxima etapa (fora desta entrega)

- Agrupar estado e handlers por assunto em hooks (`useRecebimentoOS`,
  `useCompartilhamentoRecibo`, `useFiltrosFinanceiro`...), reduzindo as props.
