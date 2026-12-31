# Especificação — pool do SQLite em memória sem fechar conexão em uso

- CA-001. `build_database_engine_options` devolve
  `poolclass=LiveThreadSafeSingletonThreadPool`, além de
  `check_same_thread=False`, para `sqlite://`, `sqlite:///:memory:` e URLs com
  `mode=memory`. SQLite em arquivo e PostgreSQL mantêm as opções atuais.
- CA-002. A limpeza do pool só fecha conexões cujas threads donas já
  terminaram. Com mais threads vivas que `pool_size`, nenhuma conexão é
  fechada e o pool cresce.
- CA-003. Uma thread que mantém a conexão em uso enquanto outras estouram o
  pool continua consultando o próprio banco em memória sem erro. Com o
  `SingletonThreadPool` original, o mesmo teste falha.
- CA-004. As conexões de threads encerradas são recolhidas: o pool não passa
  de `pool_size` quando as threads anteriores já terminaram.
- CA-005. `pool.recreate()` (usado por `engine.dispose()`) devolve a mesma
  classe.
- CA-006. A reprodução isolada (8 threads consultando `sqlite://`, recriadas
  30 vezes) não derruba o processo. Com o pool original, cai com segfault.
- CA-007. A suíte completa com `DATABASE_URL=sqlite://` e os workers
  **ligados** (`FORTCORDIS_PROCESS_ROLE=all`) termina sem segfault em três
  rodadas seguidas.
