# Plano

1. Medir, com o grafo de dependências do corpo da página, as declarações de
   cobrança e onde cada dependência é declarada.
2. Mover por script os dois trechos contínuos de cobrança para
   `hooks/useCobrancasFinanceiro.ts`, sem redigitar, deixando de fora o aviso
   de recibo que fica entre eles. Tipos dos parâmetros lidos do TypeScript na
   versão original da página.
3. Na página, chamar o hook no lugar do primeiro trecho e retirar os imports
   que ficaram sem uso.
4. Verificação: comparação textual das linhas movidas, `tsc`, lint, Vitest
   completo, `next build` e um roteiro com os dados do Stage (HC-05).
5. Stage: conferência depois do merge (HC-06).

## Rollback

Só organização de código no frontend. Basta reverter o merge.
