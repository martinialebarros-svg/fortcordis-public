# Verificação

Base: `stage` em `fdf9161`. A página passou de 1.738 para 1.634 linhas. O hook
tem 142 linhas.

| Critério | Status | Evidência |
| --- | --- | --- |
| FP-01 | aprovado localmente | Script confere que as 115 linhas que saíram da página aparecem no hook, iguais e na mesma ordem. Na página, as únicas linhas novas são o import e a chamada do hook com a desestruturação. |
| FP-02 | aprovado localmente | `npx tsc --noEmit -p .` e `npx eslint app/financeiro --max-warnings=0` saem com código 0. `tsc --noUnusedLocals` só aponta, na página, dois nomes que já estavam sem uso antes (`estaNoPeriodo` e `osPendentes`). Nenhum arquivo de `app/financeiro` contém caminho absoluto. |
| FP-03 | aprovado localmente | `npx vitest run`: 3.278 testes aprovados. Nenhum teste alterado. |
| FP-04 | aprovado localmente | `next build` concluído nas duas versões, `/financeiro` gerado. |
| FP-05 | aprovado com dados de Stage | Builds de `fdf9161` (antes) e desta branch (depois) contra a API do Stage, com um repassador que só deixa passar GET e o navegador bloqueando qualquer outro método e qualquer endereço externo. As perguntas do navegador recebem respostas fixas do roteiro (ou são canceladas), e as confirmações são aceitas. Roteiro de 9 estados no painel de meios de pagamento: cadastrar bandeira, cancelar o cadastro, cadastrar forma de pagamento, editar taxas, editar com taxa inválida, cancelar a edição e desativar uma forma. Perguntas e avisos do navegador, chamadas à API e os quatro pedidos barrados (`POST .../bandeiras-cartao`, `POST .../formas-pagamento`, `PUT .../formas-pagamento/{id}`, `DELETE .../formas-pagamento/{id}`, com o mesmo conteúdo) idênticos nas duas versões; capturas iguais pixel a pixel. Duas rodadas completas da versão nova, ambas iguais à anterior. Nenhuma escrita chegou ao repassador. |
| FP-06 | aprovado | Merge em `stage` (`1a3761c`); deploy concluído (run 51780768408, `release=1a3761c6`). Em 25/12, build do `stage` atual e build da versão anterior ao merge (`837a6a1`), contra a API do Stage, só leitura, com o mesmo roteiro de 9 estados rodado nas duas na mesma hora. Texto, campos, avisos, respostas aos prompts, chamadas à API e pedidos de escrita barrados idênticos; as 9 capturas iguais pixel a pixel. Nenhuma escrita chegou ao repassador. |
