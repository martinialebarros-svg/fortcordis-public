# Verificação

Base: `stage` em `32c8531`. Linhas depois da mudança:

- `ordens_servico.py`: de 3.342 para 2.996 linhas;
- `ordens_servico_recibo_dados.py`: 387 linhas.

| Critério | Status | Evidência |
| --- | --- | --- |
| RD-01 | aprovado | Um script com `ast` confere que os 8 nomes estão no módulo novo com o texto idêntico ao original e que as demais definições de `ordens_servico.py` ficaram iguais. O arquivo só perdeu as linhas movidas e 2 imports sem uso, e só ganhou o import do módulo novo. |
| RD-02 | aprovado | `pyflakes` não aponta nada no módulo novo. Em `ordens_servico.py`, as únicas novidades são 4 reexportações sem uso local, que o portal e os testes usam: `_montar_recibos_os`, `_carregar_dados_emissor_recibo_empresa`, `_carregar_configuracao_usuario_recibo` e `_gerar_pdf_recibos_ordens`. `import app.main` carrega sem erro com Python 3.11. |
| RD-03 | aprovado | `pytest` completo do backend, com Python 3.11 e as variáveis do CI (`DATABASE_URL=sqlite://`, `SECRET_KEY` sintético, `FORTCORDIS_PROCESS_ROLE=api`, `PYTHONPATH=tests`). `stage` sem a mudança: 3.099 aprovados e 217 pulados. Com a mudança: os mesmos 3.099 aprovados e 217 pulados, sem falha. Nenhum teste foi alterado. |
| RD-04 | aprovado | Para os 8 nomes, `ordens_servico.<nome>` é o mesmo objeto do módulo novo. No portal, `_montar_recibos_os` e `_carregar_dados_emissor_recibo_empresa` também são. |
| RD-05 | aprovado | O PR #287 foi mergeado na `stage` em `46c9694`. O deploy no Stage terminou com sucesso: `release=46c96941`, canário aprovado e nenhuma migração pendente. Comparei as leituras (`GET`) guardadas logo antes do merge com as de depois do deploy. A lista, o resumo, as cobranças e a OS ficaram idênticos byte a byte. Os 4 PDFs (recibo individual, recibos agrupados, recibos individuais em lote e pendências) têm o mesmo texto, fora a linha da hora de emissão. |
