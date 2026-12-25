# Plano

1. Medir, com o grafo de dependências do corpo da página, as declarações de
   recebimento e onde cada dependência é declarada.
2. Mover por script os quatro trechos de recebimento para
   `hooks/useRecebimentoOS.ts`, sem redigitar. Tipos dos parâmetros lidos do
   TypeScript na versão original da página.
3. Na página, chamar o hook no lugar do último trecho e retirar os imports que
   ficaram sem uso.
4. Verificação: comparação textual das linhas movidas, `tsc`, lint, Vitest
   completo, `next build` e um roteiro com os dados do Stage (RE-05).
5. Stage: conferência depois do merge (RE-06).

## Rollback

Só organização de código no frontend. Basta reverter o merge.
