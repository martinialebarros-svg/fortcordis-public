# Verificação

Base: `stage` em `d1573b8`. A página passou de 7.350 para 7.197 linhas. O hook
tem 235 linhas.

| Critério | Status | Evidência |
| --- | --- | --- |
| HF-01 | aprovado localmente | Script confere que as 177 linhas que saíram da página aparecem no hook, iguais e na mesma ordem. Na página, as únicas linhas novas são o import, a chamada do hook e a desestruturação; os demais ajustes removem imports que deixaram de ser usados. |
| HF-02 | aprovado localmente | `npx tsc --noEmit -p .` e `npx eslint app/atendimento --max-warnings=0` saem com código 0. |
| HF-03 | aprovado localmente | `npx vitest run --maxWorkers=2`: 181 arquivos e 3.253 testes aprovados. Nenhum teste alterado. |
| HF-04 | aprovado localmente | `next build` concluído nas duas versões, `/atendimento` gerado. |
| HF-05 | aprovado com dados de Stage | Builds de `d1573b8` (antes) e desta branch (depois) contra a API do Stage, com um repassador que só deixa passar GET e o navegador bloqueando qualquer outro método. Atendimento 17 (Concluído) aberto 3 vezes em cada versão. No banco de frases, as duas versões listam 33 frases, 1 na busca por "dor" e 3 na seção "Queixa principal". As 15 capturas (página, quatro abas, adendo, Bibliotecas, banco de frases, busca e filtro) são idênticas pixel a pixel entre aberturas com a mesma rolagem inicial, exceto o ícone giratório de "Gerar PDF". Nenhuma gravação; só a telemetria de performance foi barrada, nas duas versões. |
| HF-06 | aprovado | Merge em `stage` (`bca8492`, que também traz o #143, de Laudos). Deploy de Stage concluído (run 50432827443, canary `release=bca8492c` PASSED). Build do mesmo commit contra a API do Stage, só leitura: atendimento 17 aberto, as quatro abas, o formulário de adendo e as Bibliotecas; no banco de frases, 33 frases listadas, 1 na busca por "dor" e 3 na seção "Queixa principal". As 15 capturas são iguais às da verificação anterior ao merge, exceto o ícone giratório de "Gerar PDF" (16×16 px). Nenhuma gravação; só a telemetria de performance foi barrada. |
