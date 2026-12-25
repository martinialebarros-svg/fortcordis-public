# Plano

1. Listar as declarações de nível superior antes do componente e classificá-las
   em tipos, auxiliares e a caixa de seleção.
2. Mover por script cada declaração para o arquivo do seu grupo, acrescentando
   só `export`; imports de cada arquivo novo calculados pelo TypeScript
   (remoção dos não usados) e escritos no estilo do projeto.
3. No arquivo da janela, importar dos três arquivos e retirar os imports que
   ficaram sem uso.
4. Verificação: comparação textual das linhas movidas e do corpo do
   componente, `tsc`, lint, Vitest completo e `next build` nas duas versões.
5. Stage: conferência depois do merge (NA-05), quando houver token de acesso.

## Rollback

Só organização de código no frontend. Basta reverter o merge.
