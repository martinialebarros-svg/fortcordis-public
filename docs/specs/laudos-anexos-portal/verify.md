# Verificação

Base: `stage` em `5966725`. `laudos.py` passou de 3.922 para 3.818 linhas, e
`laudo_anexos_portal.py` tem 130.

| Critério | Status | Evidência |
| --- | --- | --- |
| LA-01 | aprovado | Um script com `ast` confere que os 7 nomes estão em `laudo_anexos_portal.py` com o texto idêntico ao original e que todas as demais definições de `laudos.py` ficaram iguais. Sem contar linhas em branco, `laudos.py` só perdeu as linhas movidas e só ganhou o import do módulo novo. |
| LA-02 | aprovado | `pyflakes` não aponta nada no módulo novo. Em `laudos.py`, aponta exatamente o mesmo que antes. `import app.main` carrega sem erro com Python 3.11. |
| LA-03 | aprovado | `pytest` completo do backend, com Python 3.11 e as variáveis do CI (`DATABASE_URL=sqlite://`, `SECRET_KEY` sintético, `FORTCORDIS_PROCESS_ROLE=api`, `PYTHONPATH=tests`): 3.049 aprovados e 217 pulados antes; os mesmos 3.049 aprovados e 217 pulados depois, sem erro. Nenhum teste foi alterado. São 5 aprovados a mais que na etapa 4 porque a `stage` recebeu o #248, que trouxe testes próprios. |
| LA-04 | aprovado | Para os 7 nomes, `laudos.<nome>` é o mesmo objeto que `laudo_anexos_portal.<nome>`. |
| LA-05 | aprovado | O PR #252 foi mergeado na `stage` em `96c6915`. O deploy no Stage terminou com sucesso (`release=96c69151`, canário aprovado, nenhuma migração pendente). Comparei as 118 respostas de leitura (`GET`) guardadas logo antes do merge com as de depois do deploy: 117 são idênticas byte a byte, inclusive a lista filtrada, os 36 laudos com comparação e equipe do portal, e o PDF original do eletrocardiograma. `/laudos/pendentes` só difere em `horas_uteis_decorridas`; sem esse campo, o conteúdo é igual. As rotas de escrita que usam os nomes movidos ficam cobertas pela suíte do backend (LA-03). |
