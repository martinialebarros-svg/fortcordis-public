# Precos por regiao

O mesmo exame custa diferente em Fortaleza e na regiao metropolitana. O valor que entra na ordem de servico e o dessa regiao, no horario comercial.

## Sub-features

- tabela-preco-fortaleza: a clinica de Fortaleza responde 280,00 comercial.
- tabela-preco-rm: a clinica de Maracanau responde 350,00 comercial.
- preco-os: a OS gerada usa esse mesmo valor.

## How to get to it (user POV)

- Cadastro da clinica indica a tabela (Fortaleza, regiao metropolitana, domiciliar ou personalizada).
- Ao realizar o atendimento, a OS ja nasce com o valor. A consulta direta e `GET /api/v1/tabelas-preco/clinica/<id>/preco?servico_id=<id>&tipo_horario=comercial`.

## Driving it with fortcordis-verify

Preconditions: o servico Ecocardiograma esta semeado com 280 em Fortaleza e 350 na regiao metropolitana, horario comercial.

- `python verification/fortcordis_verify.py drive` compara o preco consultado e o `valor_final` da OS. Os dois precisam ser 280,00 e 350,00.
- A prova esta em `tabela_preco` e `valor_final` dos passos `jornada-fortaleza` e `jornada-rm`.
- Plantao, domiciliar e preco negociado da clinica: `python -m pytest verification/tests/test_precos_regiao.py -q`.

## Gotchas

- A consulta da tabela le `precos_servicos`. A OS usa a regra completa, que prefere um preco negociado da clinica quando ele existe. Nesta semente os dois numeros sao iguais de proposito. Se divergirem no futuro, a OS e o valor que o cliente paga; nao altere o teste so para a consulta passar.
- Nao ha tabela de preco de producao aqui. Os numeros sao da semente sintetica.
