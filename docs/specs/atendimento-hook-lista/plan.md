# Plano

1. Medir, com o grafo de dependências do corpo da página, as declarações da
   lista lateral e conferir que nada de fora altera o estado dela.
2. Mover por script os estados (linhas 272–273 e 337–344) e o bloco de
   `carregarLista` a `limparFiltrosLista` (1152–1214) para
   `hooks/useListaAtendimentos.ts`, sem redigitar.
3. Na página, chamar o hook onde estava o primeiro estado da lista e remover o
   import que deixou de ser usado (`ATENDIMENTOS_LIST_LIMIT`).
4. Verificação: comparação textual das linhas movidas, `tsc`, lint, Vitest
   completo, `next build` e um roteiro no painel "Casos recentes" com os dados
   do Stage, comparando chamadas à API, contagem, itens e capturas.
5. Stage: conferência depois do merge (HL-06).

## Rollback

Só organização de código no frontend. Basta reverter o merge.

## Próximos hooks

Receitas e prescrição (provavelmente em partes), exames e anexos e, por
último, rascunho e autosave.
