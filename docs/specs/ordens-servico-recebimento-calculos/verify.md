# Verificação

Base: `stage` em `9c50b93`. Tamanho dos arquivos depois da mudança:

- `ordens_servico.py`: de 2.996 para 2.757 linhas;
- `app/schemas/ordem_servico.py`: 94 linhas;
- `ordens_servico_recebimento_calculos.py`: 200 linhas.

| Critério | Status | Evidência |
| --- | --- | --- |
| RC-01 | aprovado | Um script com `ast` confere três coisas: os 10 modelos estão em `app/schemas/ordem_servico.py` com texto idêntico ao original; as 8 funções estão em `ordens_servico_recebimento_calculos.py`, também idênticas; e as demais definições de `ordens_servico.py` não mudaram. O arquivo só perdeu as linhas movidas e 5 imports sem uso, e só ganhou os dois imports novos. |
| RC-02 | aprovado | `pyflakes` não aponta nada nos dois módulos novos. Em `ordens_servico.py`, as únicas novidades são 3 reexportações sem uso local, mantidas para quem importa de lá. `import app.main` carrega sem erro com Python 3.11. O esquema OpenAPI gerado (426 caminhos) é idêntico byte a byte ao da `stage`. |
| RC-03 | aprovado | `pytest` completo do backend, com Python 3.11 e as variáveis do CI (`DATABASE_URL=sqlite://`, `SECRET_KEY` sintético, `FORTCORDIS_PROCESS_ROLE=api`, `PYTHONPATH=tests`). Na `stage` sem a mudança: 3.099 aprovados e 217 pulados. Com a mudança: os mesmos 3.099 aprovados e 217 pulados, sem falha. Nenhum teste foi alterado. |
| RC-04 | aprovado | Para os 18 nomes, `ordens_servico.<nome>` é o mesmo objeto do módulo novo. |
| RC-05 | aprovado | O PR #289 foi mergeado na `stage` em `2eaf2ac`. O deploy no Stage terminou com sucesso: `release=2eaf2ac2`, canário aprovado e nenhuma migração pendente. O passo "Verify service orders on Stage with disposable data", que cria ordens descartáveis e exercita o recebimento, passou. Comparei as leituras (`GET`) guardadas logo antes do merge com as de depois do deploy: a lista, o resumo, as cobranças e a OS ficaram idênticos byte a byte. Os 4 PDFs têm o mesmo texto, fora a linha da hora de emissão. |
