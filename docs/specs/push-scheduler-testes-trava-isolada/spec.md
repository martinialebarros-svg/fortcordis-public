# Especificação — testes do scheduler de push sem depender da trava global

- CA-001. Todo teste de `PushSchedulerServiceTest` roda com
  `_SCHEDULER_RUN_LOCK` substituída por um `threading.Lock()` novo, restaurado
  ao fim do teste (`setUp` + `addCleanup`).
- CA-002. Com a trava global real ocupada (simulando o worker no meio de um
  ciclo), os testes de `PushSchedulerServiceTest` passam. Antes da correção,
  falham com `0 != 2` e com `_try_acquire_pg_scheduler_lock` não chamado.
- CA-003. Um teste novo cobre o caminho da trava local ocupada: devolve
  `processed/sent/cancelled/errors = 0` e não abre sessão de banco.
- CA-004. A suíte completa do backend (pytest, Python 3.11, `sqlite://`)
  passa nos testes de push em pelo menos três rodadas seguidas.
- CA-005. Nenhum teste é desabilitado ou pulado, e o código de produção não
  muda.
