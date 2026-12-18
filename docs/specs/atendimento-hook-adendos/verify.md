# Verificação

Base: `stage` em `fc86177`. A página passou de 7.699 para 7.626 linhas. O hook
tem 152 linhas.

| Critério | Status | Evidência |
| --- | --- | --- |
| HA-01 | aprovado localmente | Script confere que as 95 linhas que saíram da página (comentários, 5 estados e 4 ações) estão no hook, iguais. As únicas linhas novas na página são o import, a chamada do hook e a desestruturação. |
| HA-02 | aprovado localmente | `npx tsc --noEmit -p .` e `npx eslint app/atendimento --max-warnings=0` saem com código 0. |
| HA-03 | aprovado localmente | `npx vitest run --maxWorkers=2`: 181 arquivos e 3.253 testes aprovados. Nenhum teste alterado. |
| HA-04 | aprovado localmente | `next build` concluído, `/atendimento` gerado. |
| HA-05 | aprovado com dados de Stage | Builds de `11e736e` (antes) e desta branch (depois) contra a API do Stage, com um repassador que só deixa passar GET e o navegador bloqueando qualquer outro método. Atendimento 17 (Concluído) aberto 5 vezes em cada versão: as quatro abas, o formulário "Adicionar adendo" aberto e as Bibliotecas. Nenhum erro de JavaScript; só a telemetria de performance foi barrada, nas duas versões. A rolagem automática ao abrir, que depende da ordem de chegada dos dados (já registrada em `atendimento-modularizar-pagina`), ocorreu 1 vez em 5 em cada versão. Comparando aberturas com a mesma rolagem, as 12 capturas são idênticas pixel a pixel, exceto um quadrado de 16×16 px no ícone giratório de "Gerar PDF". |
| HA-06 | aprovado | Merge em `stage` (`be64412`). Deploy de Stage concluído (run 50116227241, canary `release=be64412a` PASSED). Build do mesmo commit contra a API do Stage, só leitura: atendimento 17 (Concluído) aberto, as quatro abas, aba Documentos com os adendos, formulário "Adicionar adendo" aberto e Bibliotecas. Nenhuma gravação passou pelo repassador; só a telemetria de performance foi barrada. As 12 capturas são iguais às da verificação anterior ao merge, exceto o ícone giratório de "Gerar PDF" (16×16 px). |
