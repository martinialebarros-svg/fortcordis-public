# Intenção

Etapa 1 da divisão de `backend/app/api/v1/endpoints/ordens_servico.py`, que
tem 3.780 linhas.

A etapa tira de lá o gerador do PDF de recibos das ordens de serviço e os
formatadores de texto do PDF, e os leva para um módulo novo,
`app/services/ordens_servico_recibo_pdf.py`. São 6 nomes:

- `_gerar_pdf_recibos_ordens`, que desenha o recibo individual ou agrupado;
- `_resumir_formas_pagamento_recibo`, que resume as formas de pagamento;
- `_formatar_moeda_brl`, `_formatar_data_ddmmaa`, `_texto_pdf` e
  `_desenhar_rodape_relatorio`, os formatadores e o rodapé.

## Por que este grupo

- É a maior função de montagem de PDF do arquivo, com 382 linhas. Ela só
  desenha o documento a partir dos dados recebidos: não lê o banco nem muda
  nada.
- Nenhum dos 6 nomes é substituído pelos testes.
- Nenhum deles chama um nome que os testes substituem no módulo:
  `registrar_auditoria`, `_request_meta`, `_bloquear_os_para_escrita`,
  `_gerar_pdf_cobranca_pendencias`, `_preparar_recebimento_ordem`,
  `send_financeiro_push_notification`, `cancel_pending_os_payment_reminder`,
  `send_approved_document_template` e `store_atendimento_attachment_file`.
- O portal (`portal.py`) e um teste importam `_gerar_pdf_recibos_ordens` de
  `ordens_servico`. Isso continua valendo pela reexportação.

## Fora do escopo

- **`_gerar_pdf_cobranca_pendencias`** fica em `ordens_servico.py`. Dois
  testes a substituem nesse módulo; se ela mudasse de lugar, a substituição
  deixaria de valer.
- As rotas, a montagem dos dados do recibo (`_montar_recibos_os`) e o
  restante do arquivo.
- Qualquer mudança de comportamento, de texto, de layout ou de rota da API.

## Risco

Baixo. O texto é movido literalmente, e `ordens_servico.py` reimporta os 6
nomes. Quem importa de lá continua recebendo os mesmos objetos.
