# Verificação

Base: `stage` em `1de7ad3`. Linhas depois da mudança:

- `assistente_ia_tools.py`: de 3.412 para 2.702 linhas;
- `assistente_ia_tool_base.py`: 228 linhas;
- `assistente_ia_analises.py`: 554 linhas.

| Critério | Status | Evidência |
| --- | --- | --- |
| IA-01 | aprovado | Um script com `ast` confere que os 19 nomes estão nos dois módulos novos com o texto idêntico ao original e que as demais definições de `assistente_ia_tools.py` ficaram iguais. Sem contar linhas em branco, o arquivo só perdeu as linhas movidas e os imports sem uso, e só ganhou os dois imports dos módulos novos. |
| IA-02 | aprovado | `pyflakes` não aponta nada nos dois módulos novos. Em `assistente_ia_tools.py`, as únicas novidades são 4 reexportações sem uso local: `FORECAST_APPOINTMENT_STATUSES`, `_first_day_shifted`, `_fuzzy_name_score` e `_confident_fuzzy_match`. As 4 são intencionais, porque mantêm `assistente_ia_tools.<nome>` valendo. `import app.main` carrega sem erro com Python 3.11. |
| IA-03 | aprovado | `pytest` completo do backend, com Python 3.11 e as variáveis do CI (`DATABASE_URL=sqlite://`, `SECRET_KEY` sintético, `FORTCORDIS_PROCESS_ROLE=api`, `PYTHONPATH=tests`). Antes: 3.049 aprovados e 217 pulados, medidos na etapa 1; desde então só entrou documentação. Depois: os mesmos 3.049 aprovados e 217 pulados, sem erro. Nenhum teste foi alterado. |
| IA-04 | aprovado | Para os 19 nomes, `assistente_ia_tools.<nome>` é o mesmo objeto do módulo novo. `whatsapp_bot_tools`, `assistente_ia_service` e `assistente_ia_autonomy` carregam sem erro. |
| IA-05 | aprovado | O PR #261 foi mergeado na `stage` em `778b87b`. O deploy no Stage terminou com sucesso: `release=778b87b7`, canário aprovado e nenhuma migração pendente. Comparei as 21 leituras (`GET`) da API do assistente, guardadas logo antes do merge, com as de depois do deploy: 20 são idênticas byte a byte. Em `resumo-executivo`, só muda `generated_at`; sem esse campo, o conteúdo é igual. `clinicas-360` continua respondendo 500, como antes da mudança, e é tratado à parte. As análises rodam dentro da conversa com o assistente, que chama o provedor de IA, e ficam cobertas pela suíte do backend (IA-03). |
