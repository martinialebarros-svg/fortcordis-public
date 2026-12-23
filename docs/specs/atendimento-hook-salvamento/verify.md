# Verificação

Base: `stage` em `3e6bfd2`. A página passou de 5.794 para 5.597 linhas. O hook
tem 317 linhas.

| Critério | Status | Evidência |
| --- | --- | --- |
| HS-01 | aprovado localmente | Script confere que as 234 linhas que saíram da página aparecem no hook, iguais e na mesma ordem. Na página, as únicas linhas novas são o import, a chamada do hook (com `setReceitas` e `setAdendos` embrulhados) e a desestruturação; saem também três imports que ficaram sem uso. |
| HS-02 | aprovado localmente | `npx tsc --noEmit -p .` e `npx eslint app/atendimento --max-warnings=0` saem com código 0. |
| HS-03 | aprovado localmente | `npx vitest run`: 3.274 testes aprovados (187 arquivos). Sem o ajuste do harness, os 22 casos de `atendimento-context-races.test.ts` falham com "Callback nao encontrado: executarSaveAtendimento"; com ele, passam. Com a fila de `saveAtendimento` no hook desligada de propósito (`if (false && emVoo)`), o caso "cancela save enfileirado quando outro contexto foi aberto durante a espera" falha; restaurado o código, os 22 passam. |
| HS-04 | aprovado localmente | `next build` concluído nas duas versões, `/atendimento` gerado. |
| HS-05 | aprovado com dados de Stage | Builds de `3e6bfd2` (antes) e desta branch (depois) contra a API do Stage, com um repassador que só deixa passar GET e o navegador bloqueando qualquer outro método. Atendimento 15. Roteiro de 5 estados: abertura, edição de um campo, espera do autosave, salvamento manual, nova edição e salvamento manual. Em cada estado, selo do autosave ("Alteracoes pendentes", "Falha no autosave"), botão de salvar, mensagens, chamadas à API, texto da área de trabalho e valores de todos os campos são idênticos nas duas versões (duas rodadas da anterior, três da nova). O rascunho local gravado no navegador é igual campo a campo, salvo a hora, os identificadores temporários dos itens e o identificador da aba, que também mudam entre duas rodadas da versão anterior. Capturas iguais pixel a pixel, salvo a primeira rodada da versão anterior, em que a página rolou alguns pixels durante a digitação. As gravações (`PUT /api/v1/atendimentos/15`) foram barradas pelo navegador nas duas versões; nada chegou ao servidor. |
| HS-06 | pendente | Conferência em Stage depois do merge. |
