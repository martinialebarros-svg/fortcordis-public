"""Configuracao comum da suite de testes do backend quando rodada com pytest.

Os workers de segundo plano (push, lembretes e bot de WhatsApp, Mente,
limpeza de uploads, lotes do assistente) sobem no startup do app sempre que
``FORTCORDIS_PROCESS_ROLE`` e diferente de ``api``. O padrao e ``all``, entao
todo ``with TestClient(app)`` iniciaria as threads reais durante os testes.

Com ``DATABASE_URL=sqlite://`` (banco em memoria), o SQLAlchemy usa
``SingletonThreadPool`` com ``pool_size=5``. Quando mais de cinco threads abrem
conexao, o pool fecha conexoes de outras threads mesmo em uso, e o processo
cai com segfault dentro do sqlite3. Mesmo com banco em arquivo, essas threads
disputam travas globais com os testes (ex.: ``_SCHEDULER_RUN_LOCK`` do push).

A CI ja roda todos os passos de teste com ``FORTCORDIS_PROCESS_ROLE=api``. Este
arquivo faz o pytest local se comportar igual. Ele roda antes de qualquer
modulo de teste importar ``app.core.config``, onde ``settings`` e criado uma
unica vez. ``setdefault`` respeita um valor definido explicitamente no
ambiente. Testes que precisam do ciclo de vida dos workers ajustam o papel com
``patch.object`` (ver ``test_background_worker_isolation.py``).
"""

from __future__ import annotations

import os

os.environ.setdefault("FORTCORDIS_PROCESS_ROLE", "api")
