# Intenção

Etapa 4 da divisão de `backend/app/api/v1/endpoints/ordens_servico.py`, que
tem 2.757 linhas depois da etapa 3. A etapa tira de lá duas partes que não
dependem das rotas:

1. **As consultas e os saldos**, que vão para
   `app/services/ordens_servico_consultas.py`. São 11 nomes:
   - a busca da OS com os nomes de paciente, tutor, clínica e serviço, e a
     serialização da linha;
   - a consulta filtrada da lista, com o destinatário da cobrança e a
     normalização da origem do atendimento;
   - o valor já recebido e o saldo em aberto de cada OS, com a subconsulta
     dos recebimentos ativos e a checagem das tabelas de recebimento.
2. **A preparação dos envios pelo WhatsApp**, que vai para
   `app/services/ordens_servico_whatsapp_contexto.py`. São 5 funções:
   - os números de destino;
   - o contexto de cada OS;
   - os parâmetros da cobrança individual;
   - o detalhe da cobrança agrupada;
   - os números comuns a várias OS.

   Esta parte usa a busca e o saldo da primeira.

## Por que este grupo

- Nenhum dos 16 nomes é substituído pelos testes, e nenhum chama um nome que
  os testes substituem em `ordens_servico`.
- Os testes que chamam esses nomes diretamente, por
  `ordens_servico.<nome>` ou importando de lá, continuam funcionando pela
  reexportação. São estes: `_saldo_em_aberto_os`, `_numeros_whatsapp_os`,
  `_parametros_cobranca_individual`, `_detalhe_cobranca_agrupada`,
  `_numeros_comuns_contextos_whatsapp`, `_destinatario_cobranca_sql` e
  `_query_ordens_filtradas`.

## Fora do escopo

- **Os envios em si** (`_send_ordem_servico_whatsapp`,
  `_enviar_recibo_pdf_whatsapp`, envio agrupado): continuam em
  `ordens_servico.py`, porque usam `registrar_auditoria` e
  `send_approved_document_template`, que os testes substituem lá.
- **As rotas** e qualquer mudança de comportamento, de texto ou da API.

## Risco

Baixo. O texto é movido literalmente, e o esquema OpenAPI fica idêntico.
