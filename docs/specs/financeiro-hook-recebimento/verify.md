# Verificação

Base: `stage` em `e44733c`. A página passou de 2.155 para 1.886 linhas. O hook
tem 461 linhas.

| Critério | Status | Evidência |
| --- | --- | --- |
| RE-01 | aprovado localmente | Script confere que as 317 linhas que saíram da página aparecem no hook, iguais e na mesma ordem. Na página, as únicas linhas novas são o import e a chamada do hook com a desestruturação; saem também quatro imports que ficaram sem uso. |
| RE-02 | aprovado localmente | `npx tsc --noEmit -p .` e `npx eslint app/financeiro --max-warnings=0` saem com código 0. `tsc --noUnusedLocals` só aponta, na página, dois nomes que já estavam sem uso antes (`estaNoPeriodo` e `osPendentes`). |
| RE-03 | aprovado localmente | `npx vitest run`: 3.278 testes aprovados. Nenhum teste alterado. |
| RE-04 | aprovado localmente | `next build` concluído nas duas versões, `/financeiro` gerado. |
| RE-05 | aprovado com dados de Stage | Builds de `e44733c` (antes) e desta branch (depois) contra a API do Stage, com um repassador que só deixa passar GET e o navegador bloqueando qualquer outro método e qualquer endereço externo. Aba Ordens, roteiro de 14 estados: abrir o recebimento de uma OS pendente, adicionar linha de pagamento, alterar um valor, remover a linha, confirmar, fechar; selecionar duas OS pendentes, abrir o recebimento em lote, adicionar e remover linha, confirmar, fechar; abrir o desfazer de uma OS paga, confirmar, fechar. Texto das janelas, campos, seleções, botões, avisos, chamadas à API e os três pedidos barrados (`PATCH .../receber`, `PATCH .../receber-lote`, `PATCH .../desfazer-recebimento`, com o mesmo conteúdo) idênticos nas duas versões; capturas iguais pixel a pixel. Duas rodadas completas da versão nova, ambas iguais à anterior; uma terceira, interrompida no passo 9 por demora da tela, foi descartada. Nenhuma escrita chegou ao repassador. |
| RE-06 | aprovado | Merge em `stage` (`b916f67`); deploy concluído (run 51496286468, canary `release=b916f67e` PASSED). Build do merge, idêntico no frontend à branch testada, contra a API do Stage, só leitura, com o mesmo roteiro de 14 estados. A data de recebimento sugerida é o dia corrente e virou de 23 para 24/12 entre a conferência anterior e esta; por isso a versão anterior ao merge foi rodada de novo no mesmo dia. Comparadas no mesmo dia, as duas versões têm texto das janelas, campos, seleções, botões, avisos, chamadas à API e os três pedidos barrados idênticos; capturas iguais, salvo um ponto com diferença de 1/255 de cor. Nenhuma escrita chegou ao repassador. |
