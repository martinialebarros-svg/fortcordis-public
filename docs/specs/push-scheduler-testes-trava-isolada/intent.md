# Intenção — testes do scheduler de push sem depender da trava global

## Problema

`test_run_due_once_processes_up_to_limit` e
`test_run_due_once_skips_cycle_when_distributed_lock_is_busy`
(`backend/tests/test_push_scheduler_service.py`) falham de forma intermitente
na suíte completa do backend (`AssertionError: 0 != 2` em
`payload["processed"]`). Isolados, passam.

`run_push_scheduler_due_once` começa com
`_SCHEDULER_RUN_LOCK.acquire(blocking=False)` e, se a trava estiver ocupada,
devolve `processed=0` sem tocar no banco. A trava é um `threading.Lock()`
global do módulo, compartilhado com a thread `push-scheduler-worker`.

Essa thread é iniciada de verdade durante a suíte: o startup do app
(`main.startup_schema_compatibility`) chama `start_background_workers()`
sempre que `FORTCORDIS_PROCESS_ROLE != "api"`. O padrão é `"all"`, e os
mais de 30 módulos de teste que entram num `with TestClient(app)` disparam esse
startup. Se a thread estiver no meio de um ciclo, ou sobreviver ao
`join(timeout=5)` do shutdown, o teste encontra a trava ocupada.

## Objetivo

Os testes do scheduler de push passam a usar uma trava própria, sem depender
do estado deixado por outros testes ou por threads de segundo plano.

## Não objetivos

- Não altera `push_scheduler_service.py` nem o comportamento em produção.
- Não desliga os workers de segundo plano na suíte inteira. Os testes rodam
  por `unittest discover` na CI, e não existe ponto central de configuração
  que valha para os dois executores. Fica registrado como achado separado em
  `verify.md`.
- Não desabilita nem pula testes.

## Risco

Baixo. Mudança só em teste. Rollback: reverter o PR.
