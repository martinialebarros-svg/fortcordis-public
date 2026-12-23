# Verificação

Base: `stage` em `f338001`. A página passou de 6.449 para 6.006 linhas. O hook
tem 598 linhas.

| Critério | Status | Evidência |
| --- | --- | --- |
| HA-01 | aprovado localmente | Script confere que as 493 linhas que saíram da página aparecem no hook, iguais e na mesma ordem. Na página, as únicas linhas novas são o import, a chamada do hook e a desestruturação. |
| HA-02 | aprovado localmente | `npx tsc --noEmit -p .` e `npx eslint app/atendimento --max-warnings=0` saem com código 0. |
| HA-03 | aprovado localmente | `npx vitest run`: 3.274 testes aprovados (187 arquivos). Nenhum teste alterado. |
| HA-04 | aprovado localmente | `next build` concluído nas duas versões, `/atendimento` gerado. |
| HA-05 | aprovado com dados de Stage | Builds de `f338001` (antes) e desta branch (depois) contra a API do Stage, com um repassador que só deixa passar GET e o navegador bloqueando qualquer outro método. Atendimento 15, aba de exames, exame com um PDF anexado. Roteiro de 12 estados: abertura, expandir todos, visualizar o PDF (baixado pela API de anexos), página seguinte e anterior, zoom, voltar ao padrão, fechar, pedir a remoção do anexo e cancelar na confirmação, escolher uma imagem para o exame e tentar enviar. Em cada estado, texto da janela de visualização e da confirmação, mensagens, chamadas à API, texto da área de trabalho e valores de todos os campos são idênticos nas duas versões, em duas rodadas da versão nova. Capturas iguais pixel a pixel, salvo uma faixa de 11 pixels de altura no visualizador de PDF com diferença de no máximo 9 em 255. O envio (`POST .../anexos/upload`) foi barrado pelo navegador nas duas versões, com a mesma mensagem de erro; nada chegou ao servidor. |
| HA-06 | aprovado | Merge em `stage` (`b89aeae`). O deploy desse merge (run 51182060019) parou no `npm audit` do `whatsapp-stage-backend`, por um alerta novo do `axios` sem relação com esta mudança; corrigido no #169. Deploy seguinte concluído com esta mudança incluída (`98b548f`, run 51187764429, canary `release=98b548f0` PASSED); entre `b89aeae` e `98b548f` só mudaram `package.json` e `package-lock.json` do `whatsapp-stage-backend`. Build de `b89aeae`, idêntico à branch testada no frontend, contra a API do Stage, só leitura: atendimento 15, aba de exames e o mesmo roteiro de 12 estados. Textos da visualização e da confirmação, mensagens, chamadas à API, campos e textos idênticos aos da versão anterior ao merge; capturas iguais, salvo a mesma faixa fina do visualizador de PDF (no máximo 9 em 255). O envio foi barrado pelo navegador; nada chegou ao servidor. |
