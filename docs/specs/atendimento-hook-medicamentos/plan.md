# Plano

1. Medir, com o grafo de dependências do corpo da página, as declarações de
   medicamentos e separar as da biblioteca (lista, busca, cadastro) das da
   receita (itens da prescrição).
2. Mover por script os estados (linhas 280–283, 371, 440–441), os refs (393,
   395), o índice `medicamentosFuse` (1213–1223) e as ações (4526–4644 e
   4654–4660) para `hooks/useBibliotecaMedicamentosAtendimento.ts`, sem
   redigitar.
3. Na página, chamar o hook onde estavam os primeiros estados de medicamentos e
   remover os imports e os nomes devolvidos que deixaram de ser usados.
4. Verificação: comparação textual das linhas movidas, `tsc`, lint, Vitest
   completo, `next build` e comparação visual com os dados do Stage,
   incluindo a aba Prescrição e buscas no banco de medicamentos.
5. Stage: conferência depois do merge (HM-06).

## Rollback

Só organização de código no frontend. Basta reverter o merge.

## Próximos hooks

O restante de receitas e prescrição (provavelmente em partes), exames e anexos
e, por último, rascunho e autosave.
