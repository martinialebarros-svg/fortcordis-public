# Plano

1. Mapear, com o compilador do TypeScript, as 500 declarações do corpo da
   página e as dependências entre elas. Escolher como primeiro grupo as
   declarações com "adendo" no nome: 9 declarações, 7 dependências externas.
2. Mover por script as linhas de estado e das ações para
   `hooks/useAdendosAtendimento.ts`, sem redigitar. As dependências externas
   viram parâmetros tipados e os nomes usados pela página voltam no retorno.
3. Na página, chamar o hook depois de `uploadAnexoArquivo` e remover os
   imports de tipo que deixaram de ser usados.
4. Verificação: comparação textual das linhas movidas, `tsc`, lint, Vitest
   completo, `next build` e comparação visual com os dados do Stage.
5. Stage: conferência da aba Documentos depois do merge (HA-06).

## Rollback

Só organização de código no frontend. Basta reverter o merge.

## Próximos hooks (fora desta entrega)

Mesmo método, uma área por PR: receitas e prescrição, documentos clínicos,
exames e anexos, histórico do paciente e, por último, rascunho e autosave.
