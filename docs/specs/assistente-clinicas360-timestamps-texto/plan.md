# Plano

1. Reproduzir contra Postgres local com as colunas citadas alteradas para `TEXT` (o erro aparece como `AttributeError: 'str' object has no attribute 'tzinfo'` em `_local`).
2. Tornar `_local` tolerante a texto e `date`; criar `_in_range` para os filtros por período; filtrar `None` em `_max_datetime`.
3. Adicionar testes de regressão em `backend/tests/test_assistente_ia_clinics360.py` que falham sem a correção.
4. Rodar a suíte do backend (`DATABASE_URL=sqlite://`, `SECRET_KEY` sintético, `FORTCORDIS_PROCESS_ROLE=api`, `PYTHONPATH=tests`).
5. Após o deploy em Stage, conferir a rota só com leituras e atualizar CA-003.

Rollback: reverter o commit. Não há migração nem alteração de dados.
