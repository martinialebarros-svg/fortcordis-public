# Verificação

Base: `stage` em `e480322`. A página passou de 7.626 para 7.350 linhas. O hook
tem 381 linhas.

| Critério | Status | Evidência |
| --- | --- | --- |
| HD-01 | aprovado localmente | Script confere que as 307 linhas que saíram da página aparecem no hook, iguais e na mesma ordem. Na página, as únicas linhas novas são o import, a chamada do hook e a desestruturação; os demais ajustes removem imports que deixaram de ser usados. |
| HD-02 | aprovado localmente | `npx tsc --noEmit -p .` e `npx eslint app/atendimento --max-warnings=0` saem com código 0. |
| HD-03 | aprovado localmente | `npx vitest run --maxWorkers=2`: 181 arquivos e 3.253 testes aprovados. Nenhum teste alterado. |
| HD-04 | aprovado localmente | `next build` concluído nas duas versões, `/atendimento` gerado. |
| HD-05 | aprovado com dados de Stage | Builds de `e480322` (antes) e desta branch (depois) contra a API do Stage, com um repassador que só deixa passar GET e o navegador bloqueando qualquer outro método. Atendimento 17 (Concluído) aberto 4 vezes em cada versão: as quatro abas, o formulário de adendo e as Bibliotecas, com as 12 capturas idênticas pixel a pixel, exceto o ícone giratório de "Gerar PDF". Na aba Documentos, as duas versões listam os mesmos 6 modelos (os 6 ativos que a API devolve), abrem o painel "Templates" e aplicam o primeiro modelo com capturas iguais. A única outra diferença, 23 pixels de intensidade até 4 no card "Radar do caso", também aparece entre duas execuções da mesma versão. Nenhuma gravação; só a telemetria de performance foi barrada, nas duas versões. |
| HD-06 | aprovado | Merge em `stage` (`a58664d`). Deploy de Stage concluído (run 50202074151, canary `release=a58664d1` PASSED). Build do mesmo commit contra a API do Stage, só leitura: atendimento 17 aberto, as quatro abas, o formulário de adendo e as Bibliotecas; na aba Documentos, os 6 modelos listados, o painel "Templates" aberto e um modelo aplicado. As 14 capturas são iguais às da verificação anterior ao merge, exceto o ícone giratório de "Gerar PDF" (16×16 px). Nenhuma gravação; só a telemetria de performance foi barrada. |
