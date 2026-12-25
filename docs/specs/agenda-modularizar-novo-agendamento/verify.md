# Verificação

Base: `stage` em `1a3761c`. `NovoAgendamentoModal.tsx` passou de 5.665 para
4.861 linhas. Novos: `tipos.ts` (355), `utilitarios.ts` (337) e
`SearchableSelect.tsx` (200).

| Critério | Status | Evidência |
| --- | --- | --- |
| NA-01 | aprovado localmente | Script confere que as 772 linhas não vazias movidas aparecem nos três arquivos, iguais e na mesma ordem (a declaração ganha só `export`). O trecho do arquivo da janela a partir de `export default function NovoAgendamentoModal` é idêntico ao original. |
| NA-02 | aprovado localmente | `npx tsc --noEmit -p .` e `npx eslint app/agenda --max-warnings=0` saem com código 0. `tsc --noUnusedLocals` só aponta, na janela, um nome que já estava sem uso antes (`sugestaoProximidade`). Nenhum arquivo de `app/agenda` contém caminho absoluto. |
| NA-03 | aprovado localmente | `npx vitest run`: 3.294 testes aprovados, entre eles os sete arquivos de teste que renderizam a janela. Nenhum teste alterado. |
| NA-04 | aprovado localmente | `next build` concluído nas duas versões; `/agenda` com 61 kB antes e 61,1 kB depois. |
| NA-05 | pendente | Conferência em Stage depois do merge. O token de acesso ao Stage expirou; a conferência fica para quando houver um novo. |
