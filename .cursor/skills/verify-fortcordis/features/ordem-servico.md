# Ordem de servico

Quando o atendimento e marcado como realizado, o sistema abre uma ordem de servico com o valor do exame naquela clinica.

## Sub-features

- gerar-os-fortaleza: realizado na clinica de Fortaleza cria OS de 280,00 pendente.
- gerar-os-rm: realizado em Maracanau cria OS de 350,00 pendente.
- ver-os: a leitura da OS devolve o mesmo valor e o status Pendente.

## How to get to it (user POV)

- Na agenda, mudar o status do atendimento para Realizado.
- A OS aparece no financeiro / ordens de servico. A tela consulta `GET /api/v1/ordens-servico/<id>`.

## Driving it with fortcordis-verify

Preconditions: o agendamento do passo anterior existe. `drive` faz os dois na mesma execucao.

- Marcar realizado: `PATCH /api/v1/agenda/<id>/status?status=Realizado&tipo_horario=comercial`.
- A resposta traz `os_gerada` com `numero_os` e `valor_final`.
- Ler a OS de novo e conferir `valor_final` e `status` Pendente.
- A prova sao `numero_os`, `valor_final` e o GET dentro de `jornada-fortaleza` e `jornada-rm`.

## Gotchas

- O valor nasce de `calcular_preco_servico` no momento do realizado. A tabela exibida em `/api/v1/tabelas-preco/clinica/<id>/preco` e conferida no mesmo passo e, nesta semente, coincide com a OS.
- Um preco negociado da clinica, quando existe, vence a tabela da regiao. A semente nao tem preco negociado. Esse caso esta em `verification/tests/test_precos_regiao.py`, nao na jornada.
- Marcar realizado nao passa pelo controle de custo do Google: esse status nao calcula rota.
