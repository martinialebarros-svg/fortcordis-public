# Verificação — suíte de testes local sem workers de segundo plano

| Critério | Status | Evidência |
| --- | --- | --- |
| CA-001 | aprovado localmente | `backend/tests/conftest.py`. A sonda registrou o papel efetivo `api` ao fim de cada rodada. |
| CA-002 | aprovado localmente | Com `FORTCORDIS_PROCESS_ROLE=all` no ambiente, a sonda registrou o papel `all`. |
| CA-003 | aprovado localmente | Sonda em `threading.Thread.start`: nas 3 rodadas, a única thread com nome de "worker" foi `AnyIO worker thread`, do próprio `TestClient`. Nenhum worker do app subiu. |
| CA-004 | aprovado localmente | 3 rodadas seguidas: `3049 passed, 217 skipped`, código de saída 0. |
| CA-005 | aprovado localmente | `test_background_worker_isolation.py` e `test_runtime_checks_observability.py`: 11 aprovados, também com papel `all` explícito. |

## Confirmação da causa

Base: `origin/stage` `1de7ad3`, Python 3.11.18, SQLAlchemy 2.0.23,
`backend/requirements.txt` + `requirements-test.txt`.

- **Antes:** em 13 rodadas da suíte completa com `DATABASE_URL=sqlite://`,
  8 abortaram com `Segmentation fault`. O traceback mostra o teste
  (`test_portal_access_http_flow.py`) dentro de um `TestClient` com as
  threads `push_scheduler_service`, `assistente_ia_autonomy`,
  `whatsapp_bot_worker_service`, `whatsapp_reminder_scheduler_service`,
  `upload_dedupe_cleanup_service` e `atendimento_assistente_lotes` vivas.
  A thread que caiu estava em `run_assistant_scheduler_due_once`.
- **Pool:** `app.db.database.engine` com `sqlite://` é
  `SingletonThreadPool` com `size=5`. O `_cleanup` do SQLAlchemy fecha
  conexões arbitrárias quando há mais de cinco threads, mesmo em uso.
- **Reprodução isolada, sem o app:** um script com 8 threads consultando um
  engine `sqlite://` (`check_same_thread=False`), recriadas 30 vezes,
  terminou com `Segmentation fault` (código 139) em 3 de 3 execuções.

## Risco residual

Rodar o app (não os testes) com `DATABASE_URL=sqlite://` e papel `all`
continua sujeito ao mesmo defeito do pool. Nenhum ambiente gerenciado usa essa
combinação. Uma correção no engine mudaria a semântica de conexão que vários
testes assumem e ficou fora deste PR.

`python -m unittest discover` rodado localmente sem
`FORTCORDIS_PROCESS_ROLE=api` no ambiente também continua subindo os workers.
A CI define a variável em todos os passos.
