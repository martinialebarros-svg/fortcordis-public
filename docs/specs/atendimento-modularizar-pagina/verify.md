# Verificação

Base: `stage` em `73b8491`. A página passou de 8.990 para 7.699 linhas. Os
arquivos novos têm 536 (`tipos.ts`), 151 (`constantes.ts`) e 715
(`utilitarios.ts`) linhas.

| Critério | Status | Evidência |
| --- | --- | --- |
| AM-01 | aprovado localmente | Script compara as 1.284 linhas de código do trecho original (sem os comentários de seção) com as dos três arquivos novos, tirando só o `export ` inicial: os dois conjuntos de linhas são idênticos. |
| AM-02 | aprovado localmente | `npx tsc --noEmit -p .` e `npx eslint app/atendimento --max-warnings=0` saem com código 0. |
| AM-03 | aprovado localmente | `npx vitest run --maxWorkers=2`: 181 arquivos e 3.253 testes aprovados. `app/atendimento` e `lib/atendimento*`: 28 arquivos e 271 testes. Sem o ajuste em `atendimento-pendencias.test.tsx`, o arquivo não carregava, porque o trecho que ele lê de `page.tsx` tinha mudado de lugar. |
| AM-04 | aprovado localmente | `next build` concluído, `/atendimento` gerado. |
| AM-05 | pendente | Abrir um atendimento existente em Stage depois do merge. |
