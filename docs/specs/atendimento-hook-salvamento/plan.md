# Plano

1. Medir, com o grafo de dependências do corpo da página, as declarações de
   salvamento e autosave e onde cada dependência é declarada.
2. Mover por script o trecho contínuo de `mesclarFormularioAposSalvar` a
   `saveAtendimento` para `hooks/useSalvamentoAtendimento.ts`, sem redigitar.
   Tipos dos parâmetros lidos do TypeScript na versão original da página.
3. Na página, chamar o hook no lugar do trecho, antes de
   `useReceitasAtendimento`; passar `setReceitas` e `setAdendos` embrulhados
   em funções; retirar os imports que ficaram sem uso.
4. Ajustar o harness de `atendimento-context-races.test.ts` para procurar as
   funções também no hook, e confirmar com uma falha proposital que ele
   continua cobrindo o código movido.
5. Verificação: comparação textual das linhas movidas, `tsc`, lint, Vitest
   completo, `next build` e um roteiro com os dados do Stage (HS-05).
6. Stage: conferência depois do merge (HS-06).

## Rollback

Só organização de código no frontend. Basta reverter o merge.
