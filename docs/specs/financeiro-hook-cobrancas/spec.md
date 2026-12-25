# Especificação

## Estrutura resultante

| Arquivo | Conteúdo |
| --- | --- |
| `frontend/app/financeiro/hooks/useCobrancasFinanceiro.ts` | `montarLinhasPendentes`, `preencherMensagemCobranca`, `restaurarModeloMensagem`, `inserirPlaceholderNoModelo`, `enviarCobrancaWhatsApp`, `copiarMensagemCobranca` e `baixarRelatorioPendenciasPDF`. Devolve as cinco que a página usa; as duas primeiras só são usadas dentro do hook. |
| `frontend/app/financeiro/page.tsx` | Chama `useCobrancasFinanceiro({ ... })` no ponto em que `montarLinhasPendentes` era declarada e desestrutura as cinco funções. Deixa de importar `formatCalendarDate`, `operationalTodayDateInput`, `extrairDetalheErroDownload` e `formatarData`, que só as funções movidas usavam. |

Todas as dependências do hook (modelo da mensagem e sua caixa de texto, estado
de envio pelo WhatsApp oficial, estado do carregamento das cobranças e os
filtros das OS) são declaradas antes da chamada.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| HC-01 | As linhas das funções no hook são cópias literais das que saíram da página, na mesma ordem. |
| HC-02 | `tsc --noEmit` e `eslint --max-warnings=0` passam, sem nome novo sem uso. |
| HC-03 | A suíte Vitest passa inteira, sem teste alterado. |
| HC-04 | `next build` conclui e gera `/financeiro`. |
| HC-05 | Com os dados do Stage, só leitura: inserir variável e restaurar o modelo, relatório de pendências geral e de um destinatário, copiar a mensagem e enviar a cobrança pelo WhatsApp oficial (barrada no navegador). Campos, botões, mensagem copiada, avisos, downloads, pedido barrado e chamadas iguais aos da versão anterior. |
| HC-06 | Em Stage, depois do merge, as cobranças funcionam como antes. |
