# Baixa

Dar baixa e registrar que o valor da ordem de servico entrou. A OS fica Pago. Outra OS, nao recebida, continua Pendente.

## Sub-features

- baixa: receber por pix o valor cheio da OS de Fortaleza, sem desconto e sem credito.
- ver-baixa: a leitura seguinte mostra status Pago.
- os-rm-continua-pendente: a OS de Maracanau nao muda.

## How to get to it (user POV)

- Abrir a ordem de servico e informar a forma de pagamento e o valor recebido.
- A tela envia `PATCH /api/v1/ordens-servico/<id>/receber`.

## Driving it with fortcordis-verify

Preconditions: as duas OS da jornada existem e estao Pendente.

- `python verification/fortcordis_verify.py drive` envia `{"desconto": 0, "pagamentos": [{"forma_pagamento": "pix", "valor": 280}], "destino_credito_excedente": "nenhum"}` na OS de Fortaleza.
- Espera HTTP 200 e, na leitura, `status` Pago.
- Le a OS de Maracanau e espera Pendente.
- A prova e o passo `baixa` em `jornada.json`.

## Gotchas

- Baixa parcial, desconto e credito de cliente ja tem testes em `backend/tests/test_recebimento_desconto_baixa_credito.py`. Esta jornada cobre o recebimento integral de uma OS recem-gerada, que e o caminho do dia a dia.
- Nao ha clique no formulario de baixa. O corpo e o mesmo que a tela envia.
