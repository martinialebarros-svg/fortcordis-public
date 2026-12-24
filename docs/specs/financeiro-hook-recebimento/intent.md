# Intenção

Terceira entrega da etapa 3 da divisão de `frontend/app/financeiro/page.tsx`,
que agrupa a lógica da página por assunto em hooks. As anteriores separaram o
recibo (`financeiro-hook-recibo`) e as cobranças (`financeiro-hook-cobrancas`).
Esta separa o **recebimento de OS**: abrir o recebimento de uma OS ou de um
lote, editar as linhas de pagamento, confirmar o recebimento (individual ou em
lote, com o envio opcional do recibo pelo WhatsApp oficial) e desfazer um
recebimento.

## Fora do escopo

- Qualquer mudança de comportamento, texto, layout ou chamada à API.
- O estado das janelas de recebimento, os resumos de pagamento calculados na
  página (`resumoPagamentoOS`, `resumoPagamentoLoteOS`), a validação da
  seleção (`validarSelecao`) e a recarga da lista continuam na página.
- Formas de pagamento (cadastrar, desativar, editar taxas), que ficam para a
  entrega de meios de pagamento.

## Risco

Médio. O código é movido literalmente, mas é o caminho que grava
recebimentos. Na conferência com os dados do Stage, as gravações são barradas
no navegador e compara-se o pedido que seria enviado. O hook é chamado no
lugar do último trecho movido, depois de `validarSelecao` e
`recarregarOSComGrupoAberto`, de que depende; as funções movidas dos trechos
anteriores só eram usadas nas janelas, depois da renderização.
