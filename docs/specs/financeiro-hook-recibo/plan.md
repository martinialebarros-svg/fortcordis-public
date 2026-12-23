# Plano

1. Medir, com o grafo de dependências do corpo da página, as declarações de
   cada assunto e onde cada dependência é declarada.
2. Mover por script os dois trechos contínuos do recibo para
   `hooks/useCompartilhamentoRecibo.ts`, sem redigitar. Tipos dos parâmetros
   lidos dos tipos declarados na versão original da página.
3. Na página, chamar o hook no lugar do primeiro trecho e retirar os imports
   que ficaram sem uso.
4. Verificação: comparação textual das linhas movidas, `tsc`, lint, Vitest
   completo, `next build` e um roteiro com os dados do Stage (HR-05).
5. Stage: conferência depois do merge (HR-06).

## Próximas entregas da etapa 3

Cobranças, recebimento de OS, ordens e meios de pagamento, um assunto por PR.

## Rollback

Só organização de código no frontend. Basta reverter o merge.
