# Plano

1. Medir, com o grafo de dependências do corpo da página, as declarações de
   exames e anexos e separar as que só mexem no formulário.
2. Mover por script os cinco trechos (`expandirApenasPrimeiroExame` e
   `mergeExamesNoFormulario`; `removerExame` e `aplicarExameAtualizado`;
   `atualizarExame` e `adicionarExameDoCatalogo`; `aplicarPainelExames`;
   expandir, recolher e remover vazios) para
   `hooks/useExamesFormularioAtendimento.ts`, sem redigitar. Tipos dos
   parâmetros lidos do TypeScript na versão original da página.
3. Na página, chamar o hook logo depois de `clearExamDropState` e devolver só
   os nomes que a página ainda usa.
4. Verificação: comparação textual das linhas movidas, `tsc`, lint, Vitest
   completo, `next build` e um roteiro com os dados do Stage num atendimento
   com exames (HE-05).
5. Stage: conferência depois do merge (HE-06).

## Rollback

Só organização de código no frontend. Basta reverter o merge.

## Próximos hooks

Anexos e envio de arquivos, painéis e exames personalizados do catálogo e, por
último, rascunho e autosave.
