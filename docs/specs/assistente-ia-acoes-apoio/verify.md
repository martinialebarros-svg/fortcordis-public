# Verificação

Base: `stage` em `17e8ea5`. Linhas depois da mudança:

- `assistente_ia_tools.py`: de 2.284 para 1.907 linhas;
- `assistente_ia_acoes_apoio.py`: 435 linhas.

| Critério | Status | Evidência |
| --- | --- | --- |
| AA-01 | aprovado | Um script com `ast` confere que os 20 nomes estão no módulo novo com o texto idêntico ao original e que as demais definições de `assistente_ia_tools.py` ficaram iguais. O arquivo só perdeu as linhas movidas e só ganhou o import do módulo novo. |
| AA-02 | aprovado | `pyflakes` não aponta nada no módulo novo. Em `assistente_ia_tools.py`, as únicas novidades são 2 reexportações sem uso local: `_format_message_date` e `_format_message_datetime`. `import app.main` carrega sem erro com Python 3.11. |
| AA-03 | aprovado | `pytest` completo do backend, com Python 3.11 e as variáveis do CI (`DATABASE_URL=sqlite://`, `SECRET_KEY` sintético, `FORTCORDIS_PROCESS_ROLE=api`, `PYTHONPATH=tests`). `stage` sem a mudança: 3.091 aprovados e 217 pulados. Com a mudança: os mesmos 3.091 aprovados e 217 pulados, sem erro. Nenhum teste foi alterado. |
| AA-04 | aprovado | Para os 20 nomes, `assistente_ia_tools.<nome>` é o mesmo objeto do módulo novo. `whatsapp_bot_tools`, `assistente_ia_service` e `assistente_ia_autonomy` carregam sem erro. |
| AA-05 | aprovado | O PR #277 foi mergeado na `stage` em `3b00ac3`. O deploy no Stage terminou com sucesso: `release=3b00ac33`, canário aprovado e nenhuma migração pendente. Comparei as 21 leituras (`GET`) da API do assistente, guardadas logo antes do merge, com as de depois do deploy: 19 são idênticas byte a byte. Em `clinicas-360` e `resumo-executivo`, só mudaram os campos `generated_at`, que marcam a hora da leitura; já variavam entre duas leituras seguidas antes do deploy. As funções movidas rodam dentro da conversa com o assistente e ficam cobertas pela suíte do backend (AA-03). |
