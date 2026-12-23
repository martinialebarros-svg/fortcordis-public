# Verificação

Base: `stage` em `b63a35e`. A página passou de 6.006 para 5.794 linhas. O hook
tem 312 linhas.

| Critério | Status | Evidência |
| --- | --- | --- |
| HP-01 | aprovado localmente | Script confere que as 242 linhas que saíram da página aparecem no hook, iguais e na mesma ordem. Na página, as únicas linhas novas são o import, a chamada do hook e a desestruturação; saem também três imports que ficaram sem uso. |
| HP-02 | aprovado localmente | `npx tsc --noEmit -p .` e `npx eslint app/atendimento --max-warnings=0` saem com código 0. |
| HP-03 | aprovado localmente | `npx vitest run`: 3.274 testes aprovados (187 arquivos). Nenhum teste alterado. |
| HP-04 | aprovado localmente | `next build` concluído nas duas versões, `/atendimento` gerado. |
| HP-05 | aprovado com dados de Stage | Builds de `b63a35e` (antes) e desta branch (depois) contra a API do Stage, com um repassador que só deixa passar GET e o navegador bloqueando qualquer outro método. Atendimento 15, aba de exames, com o único painel personalizado do Stage. Roteiro de 15 estados: abertura, aplicar o painel (mensagem de que os exames já estão na solicitação), gerenciar, editar o painel, tentar salvar, cancelar a edição, pedir a exclusão, cancelar na confirmação, novo painel, criar sem nome (mensagem pedindo o nome), preencher o nome, tentar criar, abrir o cadastro de exame novo no catálogo, preenchê-lo e tentar adicionar. Em cada estado, texto da janela, mensagens, chamadas à API, texto da área de trabalho e valores de todos os campos são idênticos nas duas versões, e as capturas são iguais pixel a pixel. As gravações (`PUT .../paineis/5`, `POST .../paineis` e `POST .../exames/catalogo`) foram barradas pelo navegador nas duas versões, com a mesma mensagem de erro; nada chegou ao servidor. O Stage não tem exame personalizado no catálogo, então editar e remover um exame existente do catálogo ficam cobertos só pela comparação literal do código (HP-01). |
| HP-06 | aprovado | Merge em `stage` (`e4c6762`); deploy concluído (run 51198684863, canary `release=e4c67620` PASSED). Build do merge, idêntico no frontend à branch testada, contra a API do Stage, só leitura: atendimento 15, aba de exames e o mesmo roteiro de 15 estados. Texto da janela, mensagens, chamadas à API, campos e textos idênticos aos da versão anterior ao merge; capturas iguais, salvo variação de desenho de no máximo 2 em 255 em três delas. As três gravações foram barradas pelo navegador; nada chegou ao servidor. |
