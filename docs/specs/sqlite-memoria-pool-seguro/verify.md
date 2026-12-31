# Verificação — pool do SQLite em memória sem fechar conexão em uso

| Critério | Status | Evidência |
| --- | --- | --- |
| CA-001 | aprovado localmente | `test_sqlite_memory_urls_use_live_thread_safe_pool` (3 URLs). `test_sqlite_keeps_only_its_thread_compatibility_option` e o teste de PostgreSQL seguem inalterados e aprovados. |
| CA-002 | aprovado localmente | `test_memory_pool_never_closes_connection_of_live_thread`: 6 threads vivas com `pool_size=2` mantêm as 6 conexões. |
| CA-003 | aprovado localmente | No mesmo teste, a thread que segurava a conexão lê o próprio dado (`7`). Com o `SingletonThreadPool` original no lugar, o teste **falha** (`AssertionError: 1 != 6`): o pool antigo fechou 5 conexões de threads vivas. |
| CA-004 | aprovado localmente | `test_memory_pool_closes_connections_of_finished_threads`: depois de 5 threads encerradas, o pool fica com no máximo 2 conexões. |
| CA-005 | aprovado localmente | `test_sqlite_memory_engine_uses_live_thread_safe_pool` confere `engine.pool` e `pool.recreate()`. |
| CA-006 | aprovado localmente | Reprodução isolada (abaixo). |
| CA-007 | aprovado localmente | 3 rodadas seguidas da suíte com os 7 workers ligados: `3053 passed, 217 skipped`, código de saída 0. |

## Execuções

Base: `origin/stage` `1de7ad3` (sem o `conftest.py` do PR martinialebarros-svg/fortcordis-public#259),
Python 3.11.18, SQLAlchemy 2.0.23.

- **Reprodução isolada:** script com 8 threads consultando um engine
  `sqlite://`, recriadas 30 vezes.
  - `create_engine("sqlite://", check_same_thread=False)`, pool original:
    `Segmentation fault` (código 139) em 3 de 3 execuções.
  - `create_database_engine("sqlite://")`, pool novo: 3 de 3 sem erro,
    0 exceções. Ao fim, 8 conexões no pool: as de threads encerradas foram
    recolhidas.
- **Suíte completa com workers ligados:**
  `FORTCORDIS_PROCESS_ROLE=all DATABASE_URL=sqlite:// SECRET_KEY=<sintético> PYTHONPATH=tests python -m pytest tests`.
  Uma sonda em `threading.Thread.start` confirmou que as threads
  `push-scheduler-worker`, `assistente-ia-scheduler-worker`,
  `whatsapp-bot-worker`, `whatsapp-reminder-scheduler-worker`,
  `upload-dedupe-cleanup-worker` e `atendimento-assistente-lotes` subiram.
  Resultado: 3 de 3 rodadas aprovadas. Na mesma situação antes da correção,
  8 de 13 rodadas abortaram com segfault.
- `python -m unittest discover -s backend/tests -p "test_database_connection_pool.py"`
  (forma da CI): `Ran 8 tests ... OK`.

## Risco residual

- A classe sobrescreve `_do_get` e `_cleanup` do `SingletonThreadPool`,
  que são internos do SQLAlchemy. Numa atualização da biblioteca, os testes
  de CA-002 a CA-005 indicam se o contrato mudou.
- Com muitas threads vivas ao mesmo tempo, o pool passa de `pool_size`. É o
  custo de não fechar conexão em uso: uma conexão SQLite em memória por
  thread viva.
- Os workers continuam disputando travas globais com os testes quando sobem
  (ver PR martinialebarros-svg/fortcordis-public#247 e martinialebarros-svg/fortcordis-public#259). Este PR só elimina o segfault.
