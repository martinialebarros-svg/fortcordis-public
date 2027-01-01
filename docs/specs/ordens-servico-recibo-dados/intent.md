# Intenção

Etapa 2 da divisão de `backend/app/api/v1/endpoints/ordens_servico.py`. Depois
da etapa 1, o arquivo tem 3.342 linhas.

A etapa tira de lá a **montagem dos dados do recibo** e a leva para um módulo
novo, `app/services/ordens_servico_recibo_dados.py`. São 8 nomes:

- `_montar_recibos_os`, que lê as OS recebidas e os pagamentos e monta cada
  recibo;
- `_carregar_dados_emissor_recibo_empresa` e
  `_carregar_configuracao_usuario_recibo`, que leem o emissor e a
  configuração;
- `_gerar_pdf_recibos_para_ids`, que junta tudo e chama o gerador de PDF da
  etapa 1;
- `_parse_os_ids_param`, que lê a lista de OS da rota;
- `_serialize_os`, `_to_decimal` e `CENTAVO`, de que a montagem depende. Sem
  eles, o módulo novo teria de importar de `ordens_servico.py`, e a
  importação ficaria circular.

## Por que este grupo

- Nenhum dos 8 nomes é substituído pelos testes, e nenhum chama, direta ou
  indiretamente, um nome que os testes substituem no módulo:
  `registrar_auditoria`, `_request_meta`, `_bloquear_os_para_escrita`,
  `_gerar_pdf_cobranca_pendencias`, `_preparar_recebimento_ordem`,
  `send_financeiro_push_notification`, `cancel_pending_os_payment_reminder`,
  `send_approved_document_template` e `store_atendimento_attachment_file`.
- O portal importa `_montar_recibos_os`, `_carregar_dados_emissor_recibo_empresa`
  e `_gerar_pdf_recibos_ordens` de `ordens_servico`, e os testes chamam
  `ordens_servico._serialize_os`, `_montar_recibos_os` e
  `_gerar_pdf_recibos_para_ids`. Isso continua valendo pela reexportação.

## Fora do escopo

- **Os envios pelo WhatsApp**, cogitados para esta etapa, ficam onde estão.
  Eles usam `registrar_auditoria` e `send_approved_document_template`, que os
  testes substituem em `ordens_servico`.
- As rotas e qualquer mudança de comportamento, de texto ou de API.

## Risco

Baixo. O texto é movido literalmente, e `ordens_servico.py` reimporta os 8
nomes. Quem importa de lá continua recebendo os mesmos objetos.
