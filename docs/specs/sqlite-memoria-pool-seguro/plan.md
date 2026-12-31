# Plano — pool do SQLite em memória sem fechar conexão em uso

## Fase única (engine)

1. Em `backend/app/db/database.py`:
   - `LiveThreadSafeSingletonThreadPool(SingletonThreadPool)`: registra a
     thread dona de cada conexão (`weakref`, sob trava) em `_do_get`, e
     `_cleanup` fecha só as de threads encerradas;
   - `is_sqlite_memory_url()`, com o mesmo critério do dialeto SQLite;
   - `build_database_engine_options` usa o pool novo só para SQLite em memória.
2. Testes em `backend/tests/test_database_connection_pool.py` para
   CA-001 a CA-005, confirmando que o de conexão viva falha com o pool
   original.
3. Reprodução isolada com o pool original e com o novo.
4. Três rodadas da suíte completa com `sqlite://` e papel `all`.

## Rollback

Reverter o PR. Nenhum dado ou esquema muda.
