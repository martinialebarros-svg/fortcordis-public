# Plano

1. Medir o acoplamento das áreas restantes com o grafo de dependências do
   corpo da página e escolher documentos clínicos (30 declarações, 12
   dependências externas).
2. Mover por script os blocos de estado (linhas 304, 346–357 e 434–439) e de
   ações (4512–4799) para `hooks/useDocumentosClinicosAtendimento.ts`, sem
   redigitar. Os tipos dos parâmetros vêm do compilador.
3. Na página, chamar o hook onde as ações estavam e remover os imports e os
   nomes devolvidos que deixaram de ser usados.
4. Verificação: comparação textual das linhas movidas, `tsc`, lint, Vitest
   completo, `next build` e comparação visual com os dados do Stage,
   incluindo a lista de modelos e o painel "Templates".
5. Stage: conferência depois do merge (HD-06).

## Rollback

Só organização de código no frontend. Basta reverter o merge.

## Próximos hooks

Exames e anexos, receitas e prescrição (provavelmente em partes), histórico do
paciente e, por último, rascunho e autosave.
