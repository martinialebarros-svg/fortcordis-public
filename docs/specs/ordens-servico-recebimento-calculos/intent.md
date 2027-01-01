# Intenção

Etapa 3 da divisão de `backend/app/api/v1/endpoints/ordens_servico.py`, que
tem 2.996 linhas depois da etapa 2. A etapa separa duas partes que não
dependem das rotas:

1. **Os modelos de entrada** (Pydantic) das rotas de ordens de serviço. Eles
   vão para `app/schemas/ordem_servico.py`, a pasta onde o projeto já guarda
   os modelos das outras áreas. São 10 nomes: edição, ajuste de valor,
   recebimento individual e em lote, e os envios pelo WhatsApp.
2. **As contas do recebimento**, que vão para
   `app/services/ordens_servico_recebimento_calculos.py`. São 8 funções:
   - configuração e taxas da forma de pagamento;
   - nome da bandeira do cartão;
   - valores de cada pagamento;
   - momento do recebimento;
   - saldo de crédito do cliente;
   - rateio em centavos do recebimento em lote.

Os modelos vêm antes porque o rateio do recebimento em lote usa dois deles.
Com os modelos separados, as contas não precisam importar de
`ordens_servico.py`, e não surge importação circular.

## Por que este grupo

- Nenhum dos 18 nomes é substituído pelos testes, e nenhum chama um nome que
  os testes substituem em `ordens_servico`.
- O único uso de fora é `tests/test_ordens_servico_ajuste_valor.py`, que
  importa `OrdemServicoPagamentoItemInput` de `ordens_servico`. Isso continua
  valendo pela reexportação.

## Fora do escopo

- As rotas, os envios pelo WhatsApp e qualquer mudança de comportamento, de
  texto, de validação ou da API.

## Risco

Baixo. O texto é movido literalmente e o esquema OpenAPI fica idêntico: os
nomes dos modelos não mudam.
