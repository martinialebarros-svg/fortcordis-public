# Plano

1. Criar `app/services/periodo_financeiro.py` com `periodo_para_intervalo`
   (datas locais -> limites UTC semiabertos) e `filtros_periodo` (condicoes
   SQLAlchemy adaptadas ao dialeto).
2. Trocar, em `financeiro.py`, cada par `>= data_inicio` / `<= data_fim` pelos
   filtros do helper, sem tocar em status nem formulas.
3. Testes em `tests/test_financeiro_fronteira_periodo.py`, parametrizados em
   SQLite e, quando `FINANCEIRO_TEST_POSTGRES_URL` estiver definida, PostgreSQL.
4. Confirmar que os novos testes falham no codigo anterior e passam no novo;
   rodar a suite de regressao do backend.

## Reversao

Sem migracao. Reverter o commit restaura os filtros anteriores.
