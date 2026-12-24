# Intenção

Quarta entrega da etapa 3 da divisão de `frontend/app/financeiro/page.tsx`,
que agrupa a lógica da página por assunto em hooks. As anteriores separaram o
recibo, as cobranças e o recebimento de OS. Esta separa as **ações sobre a
OS** na aba Ordens: editar uma OS, ajustar o valor final de uma OS pendente e
cancelar ou excluir uma OS.

## Fora do escopo

- Qualquer mudança de comportamento, texto, layout ou chamada à API.
- O estado das janelas de edição e de ajuste e a recarga da lista
  (`carregarDados`, `recarregarOSComGrupoAberto`) continuam na página.
- Formas de pagamento, que ficam para a última entrega da etapa.

## Risco

Médio. O código é movido literalmente, mas grava na OS (editar, ajustar valor,
cancelar, excluir). Na conferência com os dados do Stage, as gravações são
barradas no navegador e compara-se o pedido que seria enviado. As funções vêm
de três trechos da página, separados por `recarregarOSComGrupoAberto` e pela
chamada do hook de recebimento, que ficam onde estão.
