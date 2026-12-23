# Especificação

## Estrutura resultante

| Arquivo | Conteúdo |
| --- | --- |
| `frontend/app/financeiro/hooks/useCompartilhamentoRecibo.ts` | `obterContatoCompartilhamento`, `montarMensagemCompartilhamentoRecibo`, `montarAssuntoCompartilhamentoRecibo`, `inserirPlaceholderModeloRecibo`, `restaurarModeloMensagemRecibo`, `fecharPreviewRecibo`, `abrirComposerCompartilhamentoRecibo`, `obterReciboOSPDF`, `baixarReciboOSPDF`, `abrirPreviewRecibo`, `abrirPreviewReciboNovaAba`, `compartilharReciboPorEmail`, `compartilharReciboPorWhatsApp` e `confirmarCompartilhamentoRecibo`. Devolve as oito que a página usa; as demais só são usadas dentro do hook. |
| `frontend/app/financeiro/page.tsx` | Chama `useCompartilhamentoRecibo({ ... })` no ponto em que `obterContatoCompartilhamento` era declarada e desestrutura as oito funções. Deixa de importar `abrirDownloadBlob`, `abrirMailtoComMensagem`, `abrirWhatsAppComMensagem` e `compartilharArquivoSeDisponivel`, que só as funções movidas usavam. |

Todas as dependências do hook (`ordensServico`, `obterContatoDestinatarioDaOS`,
`validarSelecao`, os modelos de mensagem, as referências das caixas de texto e
o estado da janela e da prévia) são declaradas antes da chamada.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| HR-01 | As linhas das funções no hook são cópias literais das que saíram da página, na mesma ordem. |
| HR-02 | `tsc --noEmit` e `eslint --max-warnings=0` passam, sem import novo sem uso. |
| HR-03 | A suíte Vitest passa inteira, sem teste alterado. |
| HR-04 | `next build` conclui e gera `/financeiro`. |
| HR-05 | Com os dados do Stage, só leitura: modelos de mensagem (inserir variável, restaurar), prévia individual e agrupada, nova aba, baixar, gerar recibo, janelas de WhatsApp e e-mail, confirmar e limpar a seleção. Títulos, campos, seleção, downloads, destinos abertos, chamadas e capturas iguais aos da versão anterior. |
| HR-06 | Em Stage, depois do merge, o recibo funciona como antes. |
