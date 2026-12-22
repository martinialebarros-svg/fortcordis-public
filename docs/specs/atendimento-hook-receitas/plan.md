# Plano

1. Medir, com o grafo de dependências do corpo da página, as declarações de
   receitas e onde cada dependência é declarada.
2. Mover por script os estados e o ref (linhas 266–269) e as ações
   (3907–4041) para `hooks/useReceitasAtendimento.ts`, sem redigitar. Tipos
   dos parâmetros lidos do TypeScript na versão original da página.
3. Na página, chamar o hook logo depois de `saveAtendimento` e devolver só os
   nomes que a página ainda usa.
4. Verificação: comparação textual das linhas movidas, `tsc`, lint, Vitest
   completo, `next build` e um roteiro com os dados do Stage em um atendimento
   com mais de uma receita (HR-05).
5. Stage: conferência depois do merge (HR-06).

## Rollback

Só organização de código no frontend. Basta reverter o merge.

## Próximos hooks

Itens e busca da receita, exames e anexos e, por último, rascunho e autosave.
