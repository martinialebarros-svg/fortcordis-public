# Verificação

Base: `stage` em `b60f4e6`. A página passou de 2.303 para 2.155 linhas. O hook
tem 241 linhas.

| Critério | Status | Evidência |
| --- | --- | --- |
| HC-01 | aprovado localmente | Script confere que as 172 linhas que saíram da página aparecem no hook, iguais e na mesma ordem. Na página, as únicas linhas novas são o import e a chamada do hook com a desestruturação; saem também quatro imports que ficaram sem uso. |
| HC-02 | aprovado localmente | `npx tsc --noEmit -p .` e `npx eslint app/financeiro --max-warnings=0` saem com código 0. `tsc --noUnusedLocals` só aponta, na página, dois nomes que já estavam sem uso antes (`estaNoPeriodo` e `osPendentes`). |
| HC-03 | aprovado localmente | `npx vitest run`: 3.274 testes aprovados (187 arquivos). Nenhum teste alterado. |
| HC-04 | aprovado localmente | `next build` concluído nas duas versões, `/financeiro` gerado. |
| HC-05 | aprovado com dados de Stage | Builds de `b60f4e6` (antes) e desta branch (depois) contra a API do Stage, com um repassador que só deixa passar GET e o navegador bloqueando qualquer outro método e qualquer endereço externo. Aba Cobranças, roteiro de 8 estados: inserir variável no modelo, restaurar o padrão, relatório de pendências geral, abrir um destinatário, relatório do destinatário, copiar a mensagem, enviar a cobrança pelo WhatsApp oficial. Duas rodadas de cada versão. Campos, botões, mensagem copiada, avisos e confirmações, downloads (nome e tamanho), chamadas à API e o pedido de envio barrado (`POST /ordens-servico/whatsapp/cobranca-agrupada`, mesmas OS) idênticos nas duas versões. As únicas variações acontecem entre rodadas da mesma versão: o download do relatório geral às vezes termina depois da captura do passo, e a página rola alguns pixels quando a caixa da mensagem recebe o foco. Nenhuma escrita chegou ao repassador. |
| HC-06 | pendente | Conferência em Stage depois do merge. |
