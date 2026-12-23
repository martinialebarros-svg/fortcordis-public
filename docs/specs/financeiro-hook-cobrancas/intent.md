# Intenção

Segunda entrega da etapa 3 da divisão de `frontend/app/financeiro/page.tsx`,
que agrupa a lógica da página por assunto em hooks. A primeira separou o
recibo das OS recebidas (`financeiro-hook-recibo`). Esta separa as
**cobranças**: montar a mensagem de cobrança a partir do modelo, inserir
variáveis e restaurar o modelo, copiar a mensagem, enviar a cobrança pelo
WhatsApp oficial e baixar o relatório de pendências em PDF.

## Fora do escopo

- Qualquer mudança de comportamento, texto, layout ou chamada à API.
- O estado das cobranças (modelo da mensagem, grupos, paginação, filtros) e o
  carregamento dos grupos (`recarregarCobrancas`, `gruposCobrancaDestinatario`)
  continuam na página.
- O aviso de recibo pelo WhatsApp oficial (`avisarReciboPeloWhatsAppOficial`),
  que fica entre as funções de cobrança no arquivo mas é do assunto recibo.

## Risco

Baixo. O código é movido literalmente e as funções continuam recebendo os
mesmos valores, agora como parâmetros do hook. O envio pelo WhatsApp oficial
grava no servidor: na conferência com os dados do Stage ele é barrado no
navegador, e compara-se o pedido que seria enviado.
