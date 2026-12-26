# Verificação

Base: `stage` em `960e706`. `page.tsx` passou de 4.413 para 4.149 linhas.
Arquivos novos: `tipos.ts` (199 linhas) e `utilitarios.ts` (99).

| Critério | Status | Evidência |
| --- | --- | --- |
| CF-01 | aprovado localmente | Um script confere que as 25 declarações movidas (16 tipos e 9 auxiliares) estão idênticas às originais, linha a linha, tirando o `export`, e na mesma ordem relativa. As 56 linhas de imports do começo e o trecho de `page.tsx` a partir de `export default function ConfiguracoesPage` são idênticos aos originais. |
| CF-02 | aprovado localmente | `npx tsc --noEmit -p .` e `npx eslint app/configuracoes --max-warnings=0` saem com código 0. `tsc --noUnusedLocals` não aponta nada em `app/configuracoes`. Nenhum arquivo contém caminho absoluto. |
| CF-03 | aprovado localmente | `npx vitest run`: 193 arquivos e 3.298 testes aprovados. Nenhum teste foi alterado. |
| CF-04 | aprovado localmente | `next build` concluído nas duas versões, com `/configuracoes` em 33,9 kB antes e depois. |
| CF-05 | pendente | Conferência em Stage depois do merge. |
