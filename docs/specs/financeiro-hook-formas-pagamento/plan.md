# Plano

1. Medir, com o grafo de dependências do corpo da página, as dependências das
   quatro funções de meios de pagamento.
2. Mover por script o trecho para `hooks/useFormasPagamentoFinanceiro.ts`, sem
   redigitar. Tipos dos parâmetros lidos do TypeScript na versão original da
   página, sem caminho absoluto.
3. Na página, chamar o hook no lugar do trecho.
4. Verificação: comparação textual das linhas movidas, `tsc`, lint, Vitest
   completo, `next build` e um roteiro com os dados do Stage (FP-05), com as
   respostas das perguntas do navegador definidas no roteiro.
5. Stage: conferência depois do merge (FP-06).

## Rollback

Só organização de código no frontend. Basta reverter o merge.
