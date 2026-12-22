# Plano

1. Medir, com o grafo de dependências do corpo da página, as declarações dos
   itens da receita e onde cada dependência é declarada.
2. Mover por script três blocos contínuos de ações (de `updatePrescricaoItem`
   a `selecionarMedicamentoBuscaRapida`, de `toggleFormulaManipuladaPrescricao`
   a `aplicarMedicamentoNaPrescricao` e de `removerItemPrescricao` a
   `duplicarItemPrescricao`) para `hooks/useItensPrescricaoAtendimento.ts`, sem
   redigitar. Tipos dos parâmetros lidos do TypeScript na versão original da
   página.
3. Na página, chamar o hook no lugar do primeiro bloco e devolver só os nomes
   que a página ainda usa.
4. Verificação: comparação textual das linhas movidas, `tsc`, lint, Vitest
   completo, `next build` e um roteiro com os dados do Stage na aba Prescrição
   (HI-05).
5. Stage: conferência depois do merge (HI-06).

## Rollback

Só organização de código no frontend. Basta reverter o merge.

## Próximos hooks

Exames e anexos e, por último, rascunho e autosave.
