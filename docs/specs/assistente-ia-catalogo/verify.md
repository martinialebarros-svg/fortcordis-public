# Verificação

Base: `stage` em `dc9ef5e`. `assistente_ia_tools.py` passou de 3.995 para
3.412 linhas, e `assistente_ia_catalogo.py` tem 601.

| Critério | Status | Evidência |
| --- | --- | --- |
| IC-01 | aprovado localmente | Um script com `ast` confere que os 3 nomes estão em `assistente_ia_catalogo.py` com o texto idêntico ao original e que todas as demais definições de `assistente_ia_tools.py` ficaram iguais. Sem contar linhas em branco, `assistente_ia_tools.py` só perdeu as linhas movidas e só ganhou o import do módulo novo. |
| IC-02 | aprovado localmente | `pyflakes` não aponta nada no módulo novo. Em `assistente_ia_tools.py`, só aparecem a mais as 3 reexportações, que são intencionais. Some um aviso antigo: a variável local `funcionamento` de `tool_result_summary` escondia o módulo de mesmo nome importado, e com a mudança deixa de escondê-lo. O módulo novo não importa `funcionamento`, porque a função só usa a variável local. `import app.main` carrega sem erro com Python 3.11. |
| IC-03 | aprovado localmente | `pytest` completo do backend, com Python 3.11 e as variáveis do CI (`DATABASE_URL=sqlite://`, `SECRET_KEY` sintético, `FORTCORDIS_PROCESS_ROLE=api`, `PYTHONPATH=tests`): antes, 3.049 aprovados e 217 pulados; depois, os mesmos 3.049 aprovados e 217 pulados, sem erro. Nenhum teste foi alterado. |
| IC-04 | aprovado localmente | `assistente_ia_tools.<nome>` é o mesmo objeto que `assistente_ia_catalogo.<nome>` para os 3 nomes, e `assistente_ia_service.TOOL_DEFINITIONS` também é. O catálogo tem 25 ferramentas. |
| IC-05 | pendente | Antes do deploy, guardei 21 leituras da API do assistente no Stage: `status`, `radar`, `missoes`, `execucoes`, `avaliacoes`, `resumo-executivo`, `acoes`, `memorias`, `aprendizados`, `conhecimento`, `rascunhos-clinicos`, `metricas`, `conversas` e 5 conversas. Em duas capturas seguidas, só `resumo-executivo` variou. `clinicas-360` já responde 500 antes desta mudança; esse erro antigo fica para uma tarefa à parte. |
