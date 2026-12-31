# Verificação

Base: `stage` em `1fb9569`. Linhas depois da mudança:

- `assistente_ia_tools.py`: de 2.702 para 2.284 linhas;
- `assistente_ia_consultas_agenda.py`: 464 linhas.

| Critério | Status | Evidência |
| --- | --- | --- |
| IC3-01 | aprovado localmente | Um script com `ast` confere que os 8 nomes estão no módulo novo com o texto idêntico ao original e que as demais definições de `assistente_ia_tools.py` ficaram iguais. O arquivo só perdeu as linhas movidas e os imports sem uso, e só ganhou o import do módulo novo e o comentário `noqa` em `modelos`. |
| IC3-02 | aprovado localmente | `pyflakes` não aponta nada no módulo novo. Em `assistente_ia_tools.py`, as únicas novidades são 2 reexportações sem uso local: `modelos`, que um teste usa, e `ACTIVE_APPOINTMENT_STATUSES`, que vem da base. `import app.main` carrega sem erro com Python 3.11. |
| IC3-03 | aprovado localmente | `pytest` completo do backend, com Python 3.11 e as variáveis do CI (`DATABASE_URL=sqlite://`, `SECRET_KEY` sintético, `FORTCORDIS_PROCESS_ROLE=api`, `PYTHONPATH=tests`). `stage` sem a mudança: 3.054 aprovados e 217 pulados. Com a mudança: os mesmos 3.054 aprovados e 217 pulados, sem erro. Nenhum teste foi alterado. Uma primeira versão, que também movia `consultar_deslocamento_clinicas`, falhou em `test_deslocamento_entre_clinicas_reutiliza_matriz_logistica`; por isso essa função ficou no módulo original. |
| IC3-04 | aprovado localmente | Para os 8 nomes, `assistente_ia_tools.<nome>` é o mesmo objeto do módulo novo. `whatsapp_bot_tools`, `assistente_ia_service` e `assistente_ia_autonomy` carregam sem erro. |
| IC3-05 | pendente | Antes do deploy, guardei as mesmas 21 leituras da API do assistente das etapas anteriores. Em duas capturas seguidas, só variou `resumo-executivo`, no campo `generated_at`. |
