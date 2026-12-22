# Verificação

Base: `stage` em `68051e2`. A página passou de 6.807 para 6.588 linhas. O hook
tem 307 linhas.

| Critério | Status | Evidência |
| --- | --- | --- |
| HI-01 | aprovado localmente | Script confere que as 244 linhas que saíram da página aparecem no hook, iguais e na mesma ordem. Na página, as únicas linhas novas são o import, a chamada do hook e a desestruturação. |
| HI-02 | aprovado localmente | `npx tsc --noEmit -p .` e `npx eslint app/atendimento --max-warnings=0` saem com código 0. |
| HI-03 | aprovado localmente | `npx vitest run`: 3.274 testes aprovados (187 arquivos). Nenhum teste alterado. |
| HI-04 | aprovado localmente | `next build` concluído nas duas versões, `/atendimento` gerado. |
| HI-05 | aprovado com dados de Stage | Builds de `68051e2` (antes) e desta branch (depois) contra a API do Stage, com um repassador que só deixa passar GET e o navegador bloqueando qualquer outro método. Atendimento 17, aba Prescrição, roteiro de 9 estados: abertura, item manual, duplicar, mover para baixo, marcar e desmarcar fórmula manipulada, remover o último item, buscar um medicamento e selecionar o primeiro resultado. Cada passo mudou a receita (de 2 para 3 e 4 itens e de volta para 3, depois 4). Em cada estado, botões de receita, mensagens, chamadas à API do atendimento, texto da área de trabalho e valores de todos os campos são idênticos nas duas versões, também numa segunda rodada da versão nova. Capturas iguais ou com ruído de renderização de no máximo 12 em 255, já visto nas etapas anteriores; a única diferença maior (abertura, primeira rodada) não se repetiu na segunda rodada, que saiu igual pixel a pixel à versão anterior. O salvamento automático tentou gravar o atendimento nas duas versões e foi barrado pelo navegador; nada chegou ao servidor. |
| HI-06 | aprovado | Merge em `stage` (`82bd3c2`). Deploy de Stage concluído (run 51079678663, canary `release=82bd3c27` PASSED). Build de `82bd3c2`, idêntico à branch testada, contra a API do Stage, só leitura: atendimento 17, aba Prescrição e o mesmo roteiro de 9 estados. Botões, mensagens, chamadas à API, campos e textos idênticos aos da versão anterior ao merge; capturas iguais, exceto ruído de renderização de no máximo 12 em 255, já visto nas etapas anteriores. O salvamento automático foi barrado pelo navegador; nada chegou ao servidor. |
