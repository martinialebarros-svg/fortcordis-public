# Plano

1. Medir, com o grafo de dependências do corpo da página, as declarações de
   presets e conferir que nada de fora altera o estado deles.
2. Mover por script os estados (linhas 377–379) e as ações (3067–3196) para
   `hooks/usePresetsPrescricaoAtendimento.ts`, sem redigitar.
3. Na página, subir a linha de `setField` para logo depois do estado `form` e
   chamar o hook logo depois do estado de validação da prescrição.
4. Verificação: comparação textual das linhas movidas, `tsc`, lint, Vitest
   completo, `next build` e um roteiro na aba Prescrição com os dados do Stage,
   com um preset inicial gravado só no navegador.
5. Stage: conferência depois do merge (HP-06).

## Rollback

Só organização de código no frontend. Basta reverter o merge.

## Próximos hooks

O restante de receitas e prescrição (receitas complementares, itens e busca da
receita), exames e anexos e, por último, rascunho e autosave.
