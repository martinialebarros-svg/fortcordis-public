# Intenção

Quinta e última entrega da etapa 3 da divisão de
`frontend/app/financeiro/page.tsx`, que agrupa a lógica da página por assunto
em hooks. As anteriores separaram o recibo, as cobranças, o recebimento de OS
e as ações sobre a OS. Esta separa os **meios de pagamento**: cadastrar uma
bandeira de cartão, cadastrar uma forma de pagamento, desativar uma forma e
editar as taxas.

## Fora do escopo

- Qualquer mudança de comportamento, texto, layout ou chamada à API.
- A lista de bandeiras e de formas de pagamento e a recarga da página
  (`carregarDados`) continuam na página.

## Risco

Baixo a médio. O código é movido literalmente, num trecho só, e as quatro
funções só dependem da recarga e da lista de bandeiras. Elas gravam
configuração (bandeiras e formas de pagamento); na conferência com os dados do
Stage, as gravações são barradas no navegador e compara-se o pedido que seria
enviado.
