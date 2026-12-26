# Plano

1. Listar as declarações de nível superior antes do componente e separá-las em
   tipos e auxiliares.
2. Mover por script cada declaração para o arquivo do seu grupo, acrescentando
   só `export`, e incluir nos arquivos novos os imports de que precisam.
3. Em `page.tsx`, importar dos dois arquivos o que a página usa.
4. Verificação: comparação textual de cada declaração movida e do corpo do
   componente, `tsc`, lint, Vitest completo e `next build` nas duas versões.
5. Stage: conferência depois do merge (CF-05), com a chave de API do Stage.

## Rollback

É só organização de código no frontend: basta reverter o merge.
