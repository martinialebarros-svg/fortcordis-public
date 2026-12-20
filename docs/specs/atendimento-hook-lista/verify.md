# Verificação

Base: `stage` em `19c63f7`. A página passou de 7.072 para 7.021 linhas. O hook
tem 114 linhas.

| Critério | Status | Evidência |
| --- | --- | --- |
| HL-01 | aprovado localmente | Script confere que as 73 linhas que saíram da página aparecem no hook, iguais e na mesma ordem. Na página, as únicas linhas novas são o import, a chamada do hook e a desestruturação; o outro ajuste remove o import de `ATENDIMENTOS_LIST_LIMIT`, que passou para o hook. |
| HL-02 | aprovado localmente | `npx tsc --noEmit -p .` e `npx eslint app/atendimento --max-warnings=0` saem com código 0. |
| HL-03 | aprovado localmente | `npx vitest run`: 3.257 testes aprovados. Nenhum teste alterado. |
| HL-04 | aprovado localmente | `next build` concluído nas duas versões, `/atendimento` gerado. |
| HL-05 | aprovado com dados de Stage | Builds de `19c63f7` (antes) e desta branch (depois) contra a API do Stage, com um repassador que só deixa passar GET e o navegador bloqueando qualquer outro método. Atendimento 17 aberto, painel "Casos recentes" aberto e um roteiro de 10 passos: abertura, busca com Enter, status com data inicial, documentação incompleta, Limpar, clínica, Atualizar, busca sem resultado e "Limpar filtros". Em cada passo, a chamada à API de lista, a contagem, a página, o estado dos botões de paginação e o texto dos itens (hash) são idênticos nas duas versões (9 chamadas em cada). A paginação não foi exercitada porque o Stage tem 13 atendimentos, uma página só; os dois botões aparecem desligados nas duas versões. As capturas do painel são iguais, exceto ruído de renderização de no máximo 6 em 255 de intensidade, que aparece também entre duas rodadas da própria versão nova. Nenhuma gravação; só a telemetria de performance foi barrada, nas duas versões. |
| HL-06 | aprovado | Merge em `stage` (`53d0690`). Deploy de Stage concluído (run 50616046643, canary `release=53d0690d` PASSED). Build do mesmo conteúdo contra a API do Stage, só leitura: atendimento 17 aberto, painel "Casos recentes" e o mesmo roteiro de 10 passos. Chamadas à API, contagens, páginas, botões de paginação e itens idênticos aos da versão anterior ao merge, e as 9 capturas do painel idênticas pixel a pixel. Nenhuma gravação; só a telemetria de performance foi barrada. |
