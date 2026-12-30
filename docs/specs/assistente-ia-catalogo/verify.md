# Verificação

Base: `stage` em `dc9ef5e`. `assistente_ia_tools.py` passou de 3.995 para
3.412 linhas, e `assistente_ia_catalogo.py` tem 601.

| Critério | Status | Evidência |
| --- | --- | --- |
| IC-01 | aprovado | Um script com `ast` confere que os 3 nomes estão em `assistente_ia_catalogo.py` com o texto idêntico ao original e que todas as demais definições de `assistente_ia_tools.py` ficaram iguais. Sem contar linhas em branco, `assistente_ia_tools.py` só perdeu as linhas movidas e só ganhou o import do módulo novo. |
| IC-02 | aprovado | `pyflakes` não aponta nada no módulo novo. Em `assistente_ia_tools.py`, só aparecem a mais as 3 reexportações, que são intencionais. Some um aviso antigo: a variável local `funcionamento` de `tool_result_summary` escondia o módulo de mesmo nome importado, e com a mudança deixa de escondê-lo. O módulo novo não importa `funcionamento`, porque a função só usa a variável local. `import app.main` carrega sem erro com Python 3.11. |
| IC-03 | aprovado | `pytest` completo do backend, com Python 3.11 e as variáveis do CI (`DATABASE_URL=sqlite://`, `SECRET_KEY` sintético, `FORTCORDIS_PROCESS_ROLE=api`, `PYTHONPATH=tests`): antes, 3.049 aprovados e 217 pulados; depois, os mesmos 3.049 aprovados e 217 pulados, sem erro. Nenhum teste foi alterado. |
| IC-04 | aprovado | `assistente_ia_tools.<nome>` é o mesmo objeto que `assistente_ia_catalogo.<nome>` para os 3 nomes, e `assistente_ia_service.TOOL_DEFINITIONS` também é. O catálogo tem 25 ferramentas. |
| IC-05 | aprovado | O PR #255 foi mergeado na `stage` em `e96bd75`. O deploy no Stage terminou com sucesso: `release=e96bd757`, canário aprovado e nenhuma migração pendente. Comparei as 21 leituras (`GET`) da API do assistente, guardadas logo antes do merge, com as de depois do deploy: 20 são idênticas byte a byte, entre elas `status`, `conversas` e as 5 conversas abertas. Em `resumo-executivo`, só muda `generated_at`, o horário em que o resumo é gerado. Esse campo também muda entre duas leituras seguidas sem deploy. `clinicas-360` continua respondendo 500, como antes da mudança, e é tratado à parte. A conversa com ferramentas, que chama o provedor de IA, fica coberta pela suíte do backend (IC-03). |
