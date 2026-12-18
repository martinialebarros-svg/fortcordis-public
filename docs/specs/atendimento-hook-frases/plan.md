# Plano

1. Medir de novo o acoplamento das áreas restantes com o grafo de dependências
   do corpo da página e escolher a biblioteca de frases (30 declarações, 6
   dependências externas).
2. Mover por script os blocos de estado (linhas 289–293, 348–351, 353), refs
   (377, 380–381), a lista filtrada (1634–1645) e as ações (4645–4680 e
   4698–4813) para `hooks/useFrasesClinicasAtendimento.ts`, sem redigitar.
   Ficam na página `atualizarBuscaMedicamentosBiblioteca`, os estados da busca
   de medicamentos e a abertura do painel de bibliotecas.
3. Na página, chamar o hook onde estavam os primeiros estados de frases e
   remover os imports e os nomes devolvidos que deixaram de ser usados.
4. Verificação: comparação textual das linhas movidas, `tsc`, lint, Vitest
   completo, `next build` e comparação visual com os dados do Stage,
   incluindo busca e filtro no banco de frases.
5. Stage: conferência depois do merge (HF-06).

## Rollback

Só organização de código no frontend. Basta reverter o merge.

## Próximos hooks

Biblioteca de medicamentos, depois o restante de receitas e prescrição, exames
e anexos e, por último, rascunho e autosave.
