# Verificação — testes do scheduler de push sem depender da trava global

| Critério | Status | Evidência |
| --- | --- | --- |
| CA-001 | aprovado localmente | `setUp` de `PushSchedulerServiceTest` aplica `patch.object(..., "_SCHEDULER_RUN_LOCK", threading.Lock())` com `addCleanup`. |
| CA-002 | aprovado localmente | Reprodução determinística (abaixo): falha antes da correção, passa depois. |
| CA-003 | aprovado localmente | `test_run_due_once_skips_cycle_when_local_run_lock_is_busy`. |
| CA-004 | aprovado localmente | 4 rodadas completas sem falha; os 4 testes de push `PASSED` em todas as rodadas que chegaram até eles. Ver ressalva do segfault. |
| CA-005 | aprovado por revisão | Diff restrito a `backend/tests/test_push_scheduler_service.py` e a este diretório. |

## Confirmação da hipótese

Base: `origin/stage` `7d41339`, Python 3.11.18, `backend/requirements.txt` +
`requirements-test.txt`, `DATABASE_URL=sqlite://`.

- **Os workers sobem na suíte.** O traceback de um segfault (ver abaixo)
  mostra `test_portal_access_http_flow.py` dentro de um `TestClient` com as
  threads `push_scheduler_service._scheduler_worker_main`,
  `assistente_ia_autonomy._worker_main`, `whatsapp_bot_worker_service`,
  `whatsapp_reminder_scheduler_service`, `upload_dedupe_cleanup_service` e
  `atendimento_assistente_lotes` vivas. O caminho é
  `TestClient.lifespan → main.startup_schema_compatibility → start_background_workers`.
  Nenhuma variável desliga isso na suíte. `FORTCORDIS_PROCESS_ROLE=api`
  desligaria, mas só um módulo de teste o define, via `os.environ.setdefault`,
  e o efeito depende de qual módulo importa `app.core.config` primeiro.
  `WEB_PUSH_SCHEDULER_ENABLED` vale `True` por padrão.
- **Medição com plugin de sonda (pytest).** O worker de push foi iniciado 6
  vezes na suíte. Cada ciclo levou no máximo ~17 ms, e o shutdown, ~0,3 ms.
  Nenhuma thread sobreviveu ao `join(timeout=5)`. Neste ambiente a colisão
  não ocorreu espontaneamente em nenhuma rodada: a janela é curta e depende
  de carga e de tempo. Isso é coerente com uma falha que acontece "uma vez".
- **Reprodução determinística.** Script que adquire a
  `_SCHEDULER_RUN_LOCK` real (como o worker no meio de um ciclo) e roda o
  módulo de teste:
  - versão de `origin/stage`: `FAIL test_run_due_once_processes_up_to_limit`
    (`AssertionError: 0 != 2`, o mesmo erro relatado) e
    `FAIL test_run_due_once_skips_cycle_when_distributed_lock_is_busy`
    (`_try_acquire_pg_scheduler_lock` chamado 0 vezes);
  - com a correção: `Ran 4 tests ... OK`.

## Execuções da suíte completa

Comando, a partir de `backend/`:
`DATABASE_URL=sqlite:// SECRET_KEY=<sintético> PYTHONPATH=tests python -m pytest tests`

- Com a correção: 10 rodadas. 4 terminaram com
  `3045 passed, 217 skipped` e os 4 testes de push `PASSED`. 6 abortaram com
  `Segmentation fault` em `test_portal_access_http_flow.py` (~69%), antes de
  chegar aos testes de push (~72%).
- `python -m unittest discover -s backend/tests -p "test_push_scheduler_service.py"`
  (forma da CI): `Ran 4 tests ... OK`.

## Achado separado (fora do escopo): segfault na suíte

O mesmo mecanismo, workers reais rodando durante os testes, derruba o
processo: segfault no SQLite com `assistente_ia_autonomy.run_assistant_scheduler_due_once`
e outros workers consultando o banco em paralelo ao teste. Isso aconteceu
também antes da correção (2 de 3 rodadas iniciais). Não foi tratado aqui. A
correção provável é a suíte não subir os workers (por exemplo,
`FORTCORDIS_PROCESS_ROLE=api` num ponto que valha para pytest e para
`unittest discover`), o que muda o comportamento de vários módulos de teste e
pede um PR próprio.
