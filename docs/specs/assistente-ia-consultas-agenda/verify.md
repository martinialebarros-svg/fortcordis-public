# Verificação

Base: `stage` em `1fb9569`. Linhas depois da mudança:

- `assistente_ia_tools.py`: de 2.702 para 2.284 linhas;
- `assistente_ia_consultas_agenda.py`: 464 linhas.

| Critério | Status | Evidência |
| --- | --- | --- |
| IC3-01 | aprovado | Um script com `ast` confere que os 8 nomes estão no módulo novo com o texto idêntico ao original e que as demais definições de `assistente_ia_tools.py` ficaram iguais. O arquivo só perdeu as linhas movidas e os imports sem uso, e só ganhou o import do módulo novo e o comentário `noqa` em `modelos`. |
| IC3-02 | aprovado | `pyflakes` não aponta nada no módulo novo. Em `assistente_ia_tools.py`, as únicas novidades são 2 reexportações sem uso local: `modelos`, que um teste usa, e `ACTIVE_APPOINTMENT_STATUSES`, que vem da base. `import app.main` carrega sem erro com Python 3.11. |
| IC3-03 | aprovado | `pytest` completo do backend, com Python 3.11 e as variáveis do CI (`DATABASE_URL=sqlite://`, `SECRET_KEY` sintético, `FORTCORDIS_PROCESS_ROLE=api`, `PYTHONPATH=tests`). `stage` sem a mudança: 3.054 aprovados e 217 pulados. Com a mudança: os mesmos 3.054 aprovados e 217 pulados, sem erro. Nenhum teste foi alterado. Uma primeira versão, que também movia `consultar_deslocamento_clinicas`, falhou em `test_deslocamento_entre_clinicas_reutiliza_matriz_logistica`; por isso essa função ficou no módulo original. |
| IC3-04 | aprovado | Para os 8 nomes, `assistente_ia_tools.<nome>` é o mesmo objeto do módulo novo. `whatsapp_bot_tools`, `assistente_ia_service` e `assistente_ia_autonomy` carregam sem erro. |
| IC3-05 | aprovado | O PR #267 foi mergeado na `stage` em `9f324f2`. O deploy no Stage terminou com sucesso: `release=9f324f2e`, canário aprovado e nenhuma migração pendente. Comparei as 21 leituras (`GET`) da API do assistente, guardadas logo antes do merge, com as de depois do deploy: 19 são idênticas byte a byte. Em `resumo-executivo`, mudaram só `generated_at` e `date`, porque o dia virou entre as duas leituras. `clinicas-360` respondia 500 antes e passou a responder 200 porque, entre as duas leituras, entrou na `stage` a correção de outra sessão (#258, "clinicas-360 tolera timestamps legados em texto"), que não tem relação com esta mudança. As ferramentas movidas rodam dentro da conversa com o assistente e ficam cobertas pela suíte do backend (IC3-03). |
