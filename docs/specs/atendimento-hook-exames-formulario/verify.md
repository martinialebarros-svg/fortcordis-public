# Verificação

Base: `stage` em `569740b`. A página passou de 6.588 para 6.449 linhas. O hook
tem 230 linhas.

| Critério | Status | Evidência |
| --- | --- | --- |
| HE-01 | aprovado localmente | Script confere que as 165 linhas que saíram da página aparecem no hook, iguais e na mesma ordem. Na página, as únicas linhas novas são o import, a chamada do hook e a desestruturação. |
| HE-02 | aprovado localmente | `npx tsc --noEmit -p .` e `npx eslint app/atendimento --max-warnings=0` saem com código 0. |
| HE-03 | aprovado localmente | `npx vitest run`: 3.274 testes aprovados (187 arquivos). Nenhum teste alterado. |
| HE-04 | aprovado localmente | `next build` concluído nas duas versões, `/atendimento` gerado. |
| HE-05 | aprovado com dados de Stage | Builds de `569740b` (antes) e desta branch (depois) contra a API do Stage, com um repassador que só deixa passar GET e o navegador bloqueando qualquer outro método. Atendimento 15 (dois exames salvos, um com anexo), aba de exames, roteiro de 12 estados: abertura, recolher todos, expandir todos, buscar "hemo", adicionar o hemograma do catálogo, selecionar e aplicar o painel, editar a observação, remover vazios, remover o exame novo e excluir um exame salvo (com a confirmação). Em cada estado, mensagens, chamadas à API do atendimento, texto da área de trabalho e valores de todos os campos são idênticos nas duas versões, em duas rodadas de cada. Capturas iguais pixel a pixel entre a segunda rodada da versão anterior e as duas da nova; a primeira rodada da versão anterior diferia em dois estados só no momento em que o salvamento automático tentou gravar (aviso de falha já visível ou ainda não). O salvamento automático foi barrado pelo navegador nas duas versões; nada chegou ao servidor. |
| HE-06 | aprovado | Merge em `stage` (`efa2b3c`). Deploy de Stage concluído (run 51099096427, canary `release=efa2b3c8` PASSED). Build de `efa2b3c`, idêntico à branch testada, contra a API do Stage, só leitura: atendimento 15, aba de exames e o mesmo roteiro de 12 estados. Mensagens, chamadas à API, campos e textos idênticos aos da versão anterior ao merge, e as 12 capturas iguais pixel a pixel. O salvamento automático foi barrado pelo navegador; nada chegou ao servidor. |
