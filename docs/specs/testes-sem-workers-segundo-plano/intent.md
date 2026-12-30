# Intenção — suíte de testes local sem workers de segundo plano

## Problema

A suíte completa do backend, rodada localmente com
`DATABASE_URL=sqlite:// ... python -m pytest tests`, aborta com
`Segmentation fault` em boa parte das rodadas (6 de 10 e 2 de 3 em medições
de 29/12/2026), quase sempre em `test_portal_access_http_flow.py`.

Causa:

1. Todo `with TestClient(app)` dispara o startup do app, que chama
   `start_background_workers()` quando `FORTCORDIS_PROCESS_ROLE != "api"`. O
   padrão é `all`, então sobem 7 threads reais (push, lembretes e bot de
   WhatsApp, Mente, limpeza de uploads, lotes do assistente), além das
   threads do próprio teste.
2. Com `sqlite://`, o SQLAlchemy 2.0 usa `SingletonThreadPool(pool_size=5)`.
   Quando mais de cinco threads abrem conexão, o pool fecha conexões de
   **outras** threads mesmo em uso (comportamento documentado do SQLAlchemy).
   Com `check_same_thread=False`, o fechamento acontece no meio de uma
   consulta e derruba o processo dentro do sqlite3.

A CI não sofre com isso porque todos os passos de teste definem
`FORTCORDIS_PROCESS_ROLE: api`. A execução local com pytest não define.

## Objetivo

O pytest local roda a suíte nas mesmas condições da CI, sem subir os workers
de segundo plano, e deixa de abortar com segfault.

## Não objetivos

- Não altera o engine nem o pool de `app/db/database.py`. Rodar o app com
  `sqlite://` e papel `all` continua frágil. Isso fica registrado como risco
  residual em `verify.md`.
- Não altera `unittest discover` local sem variáveis (não há ponto comum aos
  dois executores). A CI já define o papel.
- Não altera workflows, código de produção nem desabilita testes.

## Risco

Baixo. Só muda o padrão de uma variável de ambiente durante o pytest, e um
valor explícito no ambiente prevalece. Rollback: remover
`backend/tests/conftest.py`.
