# Verificação

Base: `stage` em `5c432e9`. A página passou de 2.558 para 2.303 linhas. O hook
tem 355 linhas.

| Critério | Status | Evidência |
| --- | --- | --- |
| HR-01 | aprovado localmente | Script confere que as 279 linhas que saíram da página aparecem no hook, iguais e na mesma ordem. Na página, as únicas linhas novas são o import e a chamada do hook com a desestruturação; saem também quatro imports que ficaram sem uso. |
| HR-02 | aprovado localmente | `npx tsc --noEmit -p .` e `npx eslint app/financeiro --max-warnings=0` saem com código 0. `tsc --noUnusedLocals` não aponta nenhum nome sem uso novo na página nem no hook. |
| HR-03 | aprovado localmente | `npx vitest run`: 3.274 testes aprovados (187 arquivos). Nenhum teste alterado. |
| HR-04 | aprovado localmente | `next build` concluído nas duas versões, `/financeiro` gerado. |
| HR-05 | aprovado com dados de Stage | Builds de `5c432e9` (antes) e desta branch (depois) contra a API do Stage, com um repassador que só deixa passar GET e o navegador bloqueando qualquer outro método e qualquer endereço externo; `window.open` só registra o destino. Aba Ordens, roteiro de 15 estados: inserir variável e restaurar os dois modelos de mensagem, prévia de uma OS, abrir em nova aba, baixar pela prévia, gerar recibo pela linha, janela de WhatsApp e confirmação, janela de e-mail e cancelamento, duas OS selecionadas, prévia agrupada, recibo agrupado, janela de e-mail agrupada e confirmação, limpar seleção. Títulos das janelas, valores dos campos, caixas marcadas, downloads, destinos abertos (prévia, `wa.me`, `mailto:`), avisos e chamadas à API idênticos nas duas versões. As únicas diferenças vêm do PDF gerado pelo servidor, que imprime a hora da geração: o minuto no nome do arquivo agrupado, 1 byte no tamanho e esse trecho da prévia na captura. Nenhuma escrita chegou ao repassador. |
| HR-06 | pendente | Conferência em Stage depois do merge. |
