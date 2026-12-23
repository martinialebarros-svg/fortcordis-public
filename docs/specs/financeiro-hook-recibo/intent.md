# Intenção

Primeira entrega da etapa 3 da divisão de `frontend/app/financeiro/page.tsx`.
As etapas 1 e 2 tiraram da página os tipos, as funções puras e os blocos
visuais (abas e modais). A etapa 3 agrupa a **lógica** da página por assunto,
em hooks. Esta entrega separa o **recibo das OS recebidas**: gerar o PDF, abrir
a prévia, baixar, montar mensagem e assunto a partir dos modelos e compartilhar
por e-mail ou WhatsApp.

## Por que este assunto primeiro

São dois trechos contínuos (cerca de 280 linhas), com dependências claras, e o
servidor só é consultado com leituras (GET do PDF e da conferência da seleção).
Dá para conferir tudo com os dados do Stage sem gravar nada.

## Fora do escopo

- Qualquer mudança de comportamento, texto, layout ou chamada à API.
- O estado do recibo (janela de compartilhamento, prévia, modelos de mensagem,
  seleção) continua na página.
- O aviso pelo WhatsApp oficial (`avisarReciboPeloWhatsAppOficial`), que grava
  no servidor, e a seleção de OS, que também serve à baixa em lote.

## Risco

Baixo. O código é movido literalmente e as funções continuam recebendo os
mesmos valores, agora como parâmetros do hook.
