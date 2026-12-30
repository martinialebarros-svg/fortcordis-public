# Especificação — suíte de testes local sem workers de segundo plano

- CA-001. `backend/tests/conftest.py` define
  `FORTCORDIS_PROCESS_ROLE=api` com `os.environ.setdefault` antes de qualquer
  módulo de teste importar `app.core.config`.
- CA-002. Um valor de `FORTCORDIS_PROCESS_ROLE` definido explicitamente no
  ambiente continua valendo.
- CA-003. Durante a suíte completa com pytest, nenhuma thread de worker de
  segundo plano é iniciada pelo startup do app.
- CA-004. A suíte completa
  (`DATABASE_URL=sqlite:// SECRET_KEY=<sintético> PYTHONPATH=tests python -m pytest tests`,
  Python 3.11) termina sem segfault e sem falhas em pelo menos três rodadas
  seguidas.
- CA-005. Os testes que exercitam o ciclo de vida dos workers
  (`test_background_worker_isolation.py`, `test_runtime_checks_observability.py`)
  continuam passando, porque ajustam o papel com `patch.object`.
