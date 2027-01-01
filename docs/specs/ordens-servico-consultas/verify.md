# Verificação

Base: `stage` em `86374bd`. Tamanho dos arquivos depois da mudança:

- `ordens_servico.py`: de 2.757 para 2.387 linhas;
- `ordens_servico_consultas.py`: 282 linhas;
- `ordens_servico_whatsapp_contexto.py`: 154 linhas.

| Critério | Status | Evidência |
| --- | --- | --- |
| CQ-01 | aprovado | Um script com `ast` confere três coisas: os 11 nomes de consulta estão no módulo novo com texto idêntico ao original, as 5 funções do WhatsApp também, e as demais definições de `ordens_servico.py` não mudaram. O arquivo só perdeu as linhas movidas e 4 imports sem uso, e ganhou apenas os dois imports novos. |
| CQ-02 | aprovado | `pyflakes` não aponta nada nos dois módulos novos. Em `ordens_servico.py`, as únicas novidades são 2 reexportações sem uso local (`ORIGENS_ATENDIMENTO_OS` e `_numeros_whatsapp_os`), mantidas para quem importa de lá. `import app.main` carrega sem erro com Python 3.11, e o esquema OpenAPI gerado é idêntico byte a byte ao da `stage`. |
| CQ-03 | aprovado | `pytest` completo do backend, com Python 3.11 e as variáveis do CI (`DATABASE_URL=sqlite://`, `SECRET_KEY` sintético, `FORTCORDIS_PROCESS_ROLE=api`, `PYTHONPATH=tests`). Na `stage` sem a mudança: 3.099 aprovados e 217 pulados. Com a mudança: os mesmos 3.099 aprovados e 217 pulados, sem falha. Nenhum teste foi alterado. |
| CQ-04 | aprovado | Para os 16 nomes, `ordens_servico.<nome>` é o mesmo objeto do módulo novo. |
| CQ-05 | pendente | Será conferido depois do merge e do deploy no Stage. Antes, foram guardados a lista (sem filtro, por status, por origem e paginada), o resumo, as cobranças (com e sem filtro), uma OS e os 4 PDFs. Duas leituras seguidas já davam o mesmo conteúdo, e os PDFs, o mesmo texto fora a hora de emissão. |
