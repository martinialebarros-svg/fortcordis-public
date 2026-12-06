# Especificacao

## Regras

- FP-001: o periodo `data_inicio..data_fim` (datas `YYYY-MM-DD`, inclusivas, no
  calendario de America/Fortaleza) vira o intervalo semiaberto
  `coluna >= inicio_do_dia(data_inicio) AND coluna < inicio_do_dia(data_fim + 1 dia)`.
- FP-002: `inicio_do_dia` e 00:00 em America/Fortaleza convertido para UTC. Em
  PostgreSQL (colunas `timestamptz`) os limites vao em UTC; em SQLite, que guarda
  a hora de parede sem offset, os limites vao como hora local sem offset.
- FP-003: a regra fica num unico helper, `app/services/periodo_financeiro.py`
  (`periodo_para_intervalo` + `filtros_periodo`), usado por todos os pontos abaixo.
- FP-004: lado ausente (`None` ou string vazia) nao filtra, como antes.
- FP-005: data em formato invalido responde `422` em vez de erro interno.
- FP-006: status, formulas, categorias e formato de resposta nao mudam.

## Pontos cobertos (`app/api/v1/endpoints/financeiro.py`)

- `GET /financeiro/relatorios/dre`
- `GET /financeiro/relatorios/categorias`
- `GET /financeiro/relatorios/dados-grafico` (mensal e semanal)
- `GET /financeiro/relatorios/taxas-forma-pagamento`
- `GET /financeiro/contas-pagar` e `GET /financeiro/contas-receber` (`data_vencimento`)
- `GET /financeiro/transacoes`
- `GET /financeiro/creditos/movimentos`

## Criterios de aceitacao

- CA-001: saidas `Pago` em 30/11 00:00, 15:00 e 23:59 (-03) entram no DRE, em
  categorias e em dados-grafico de novembro.
- CA-002: lancamento em 01/12 00:00 -03 nao entra em novembro.
- CA-003: conta a pagar (e a receber) com vencimento em 30/11 aparece no filtro de novembro.
- CA-004: o comportamento vale em SQLite e em PostgreSQL.
- CA-005: `test_relatorios_agregacao_memoria.py` e `test_gestao_financeira.py`
  continuam passando.
