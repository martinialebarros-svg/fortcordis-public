# Verificação

Base: `stage` em `907b45d`. A página passou de 7.197 para 7.072 linhas. O hook
tem 205 linhas.

| Critério | Status | Evidência |
| --- | --- | --- |
| HM-01 | aprovado localmente | Script confere que as 146 linhas que saíram da página aparecem no hook, iguais e na mesma ordem. Na página, as únicas linhas novas são o import, a chamada do hook e a desestruturação; os demais ajustes removem imports que deixaram de ser usados. |
| HM-02 | aprovado localmente | `npx tsc --noEmit -p .` e `npx eslint app/atendimento --max-warnings=0` saem com código 0. |
| HM-03 | aprovado localmente | `npx vitest run --maxWorkers=2`: 3.257 testes aprovados. Nenhum teste alterado. |
| HM-04 | aprovado localmente | `next build` concluído nas duas versões, `/atendimento` gerado. |
| HM-05 | aprovado com dados de Stage | Builds de `907b45d` (antes) e desta branch (depois) contra a API do Stage, com um repassador que só deixa passar GET e o navegador bloqueando qualquer outro método. Atendimento 17 (Concluído) aberto 3 vezes em cada versão; uma abertura da versão anterior estourou o tempo de carga da rede e ficou fora da comparação. No banco de medicamentos, o texto exibido é idêntico nas duas versões, sem busca e nas buscas por "furo" e "pimo" (mesmo hash do conteúdo). As 15 capturas (página, quatro abas incluindo Prescrição, adendo, Bibliotecas, banco de medicamentos e as duas buscas) são idênticas pixel a pixel, exceto o ícone giratório de "Gerar PDF". Nenhuma gravação; só a telemetria de performance foi barrada, nas duas versões. |
| HM-06 | aprovado | Merge em `stage` (`6ff0965`). Deploy de Stage concluído (run 50437026349, canary `release=6ff0965d` PASSED). Build do mesmo commit contra a API do Stage, só leitura: atendimento 17 aberto, as quatro abas, o formulário de adendo e as Bibliotecas; no banco de medicamentos, texto idêntico ao de antes do merge, sem busca e nas buscas por "furo" e "pimo". As capturas são iguais às da verificação anterior ao merge, exceto o ícone giratório de "Gerar PDF" e o ícone da busca de paciente na abertura (11×8 px), que também varia entre aberturas da versão anterior. A primeira abertura caiu na rolagem automática já registrada em `atendimento-modularizar-pagina` e foi repetida. Nenhuma gravação; só a telemetria de performance foi barrada. |
