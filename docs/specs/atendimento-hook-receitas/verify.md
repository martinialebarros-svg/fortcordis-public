# Verificação

Base: `stage` em `82ecc4b`. A página passou de 6.913 para 6.807 linhas. O hook
tem 213 linhas.

| Critério | Status | Evidência |
| --- | --- | --- |
| HR-01 | aprovado localmente | Script confere que as 139 linhas que saíram da página aparecem no hook, iguais e na mesma ordem. Na página, as únicas linhas novas são o import, a chamada do hook e a desestruturação. |
| HR-02 | aprovado localmente | `npx tsc --noEmit -p .` e `npx eslint app/atendimento --max-warnings=0` saem com código 0. |
| HR-03 | aprovado localmente | `npx vitest run`: 3.267 testes aprovados. Nenhum teste alterado. |
| HR-04 | aprovado localmente | `next build` concluído nas duas versões, `/atendimento` gerado. |
| HR-05 | aprovado com dados de Stage | Builds de `82ecc4b` (antes) e desta branch (depois) contra a API do Stage, com um repassador que só deixa passar GET e o navegador bloqueando qualquer outro método. Atendimento 17 (Concluído, com a receita do dia emitida e uma receita complementar em rascunho), aba Prescrição. Roteiro de 4 estados: abertura, troca para a "Receita 2", volta para a "Receita do dia" e "Nova receita". Em cada estado, os botões de receita (com o indicador de ativa), as mensagens, as chamadas à API do atendimento, o texto da área de trabalho e os valores de todos os campos são idênticos nas duas versões; as capturas de página inteira são iguais pixel a pixel, também numa segunda rodada da versão nova. Em "Nova receita", a tela tenta salvar o atendimento antes de criar a receita; essa gravação foi barrada pelo navegador nas duas versões, com a mesma mensagem de erro. Nada chegou ao servidor. |
| HR-06 | aprovado | Merge em `stage` (`a9b5be0`). Deploy de Stage concluído (run 51053120385, canary `release=a9b5be05` PASSED). Build de `a9b5be0` (que inclui também o #161, só em Laudos) contra a API do Stage, só leitura: atendimento 17, aba Prescrição e o mesmo roteiro de 4 estados. Botões de receita, mensagens, chamadas à API, campos e textos idênticos aos da versão anterior ao merge; capturas iguais, exceto ruído de renderização de no máximo 12 em 255 num card, já visto nas etapas anteriores. A gravação de "Nova receita" foi barrada pelo navegador; nada chegou ao servidor. |
