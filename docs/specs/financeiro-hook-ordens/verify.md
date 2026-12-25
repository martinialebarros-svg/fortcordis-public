# Verificação

Base: `stage` em `dc5304d`. A página passou de 1.886 para 1.738 linhas. O hook
tem 272 linhas.

| Critério | Status | Evidência |
| --- | --- | --- |
| OR-01 | aprovado localmente | Script confere que as 184 linhas que saíram da página aparecem no hook, iguais e na mesma ordem. Na página, as únicas linhas novas são o import e a chamada do hook com a desestruturação; sai também um import que ficou sem uso. |
| OR-02 | aprovado localmente | `npx tsc --noEmit -p .` e `npx eslint app/financeiro --max-warnings=0` saem com código 0. `tsc --noUnusedLocals` só aponta, na página, dois nomes que já estavam sem uso antes (`estaNoPeriodo` e `osPendentes`). Na primeira versão do PR, quatro tipos do hook citavam `OrdemServico` por um caminho absoluto da máquina local, que compilava ali e falhou no CI (`tipos-devem-compilar`); trocados pelo nome importado de `../tipos`. Só tipos mudaram, o código gerado é o mesmo, e nenhum outro arquivo do frontend tem caminho absoluto. |
| OR-03 | aprovado localmente | `npx vitest run`: 3.278 testes aprovados. Nenhum teste alterado. |
| OR-04 | aprovado localmente | `next build` concluído nas duas versões, `/financeiro` gerado. |
| OR-05 | aprovado com dados de Stage | Builds de `dc5304d` (antes) e desta branch (depois) contra a API do Stage, com um repassador que só deixa passar GET e o navegador bloqueando qualquer outro método e qualquer endereço externo; confirmações do navegador aceitas automaticamente. Aba Ordens, roteiro de 11 estados: abrir a edição de uma OS, alterar desconto e observações, salvar, fechar, reabrir e salvar sem mudança; abrir o ajuste de valor, preencher valor e motivo, confirmar, fechar; excluir uma OS. Texto das janelas, campos, botões, avisos, chamadas à API e os três pedidos barrados (`PUT /ordens-servico/{id}`, `PATCH .../ajustar-valor`, `DELETE /ordens-servico/{id}`, com o mesmo conteúdo) idênticos nas duas versões; capturas iguais pixel a pixel. Duas rodadas completas da versão nova, ambas iguais à anterior. Nenhuma escrita chegou ao repassador. |
| OR-06 | aprovado | Merge em `stage` (`f3303aa`); deploy concluído (run 51505965608, canary `release=f3303aa7` PASSED). Build novo do merge, já com a correção dos tipos, contra a API do Stage, só leitura, com o mesmo roteiro de 11 estados; a versão anterior ao merge foi rodada de novo na mesma hora. Texto das janelas, campos, botões, avisos, chamadas à API e os três pedidos barrados idênticos; capturas iguais pixel a pixel. Nenhuma escrita chegou ao repassador. |
