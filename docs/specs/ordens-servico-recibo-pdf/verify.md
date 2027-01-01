# Verificação

Base: `stage` em `f5c5692`. Linhas depois da mudança:

- `ordens_servico.py`: de 3.780 para 3.342 linhas;
- `ordens_servico_recibo_pdf.py`: 473 linhas.

| Critério | Status | Evidência |
| --- | --- | --- |
| RP-01 | aprovado | Um script com `ast` confere que os 6 nomes estão no módulo novo com o texto idêntico ao original e que as demais definições de `ordens_servico.py` ficaram iguais. O arquivo só perdeu as linhas movidas e 3 imports sem uso, e só ganhou o import do módulo novo. |
| RP-02 | aprovado | `pyflakes` não aponta nada no módulo novo. Em `ordens_servico.py`, a única novidade é a reexportação sem uso local de `_resumir_formas_pagamento_recibo`. `import app.main` carrega sem erro com Python 3.11. |
| RP-03 | aprovado | `pytest` completo do backend, com Python 3.11 e as variáveis do CI (`DATABASE_URL=sqlite://`, `SECRET_KEY` sintético, `FORTCORDIS_PROCESS_ROLE=api`, `PYTHONPATH=tests`). Com a mudança: 3.099 aprovados, 217 pulados e 3 subfalhas. `stage` sem a mudança: 3.098 aprovados, 217 pulados, as mesmas 3 subfalhas e 1 falha. As 3 subfalhas estão em `test_contrato_pacotes_agenda_atendimento.py` e vêm de antes desta mudança: as duas rotas do receituário de controle especial (#280) não constam no contrato de rotas do Atendimento. A falha a mais da `stage`, `test_memory_pool_never_closes_connection_of_live_thread`, é intermitente: rodando o arquivo sozinho três vezes, ela falhou em duas. Não tem relação com ordens de serviço. Nenhum teste foi alterado. |
| RP-04 | aprovado | Para os 6 nomes, `ordens_servico.<nome>` é o mesmo objeto do módulo novo, e `portal._gerar_pdf_recibos_ordens` também. |
| RP-05 | aprovado | O PR #282 foi mergeado na `stage` em `f2947e2`. O primeiro deploy foi pulado porque o `quality-gate` falhou num teste da Gestão que só falhava em 1º de janeiro de 2027 e não tem relação com esta mudança; ele foi corrigido no #283. O deploy seguinte, em `1c238bc` e já com as duas mudanças, terminou com sucesso: `release=1c238bcf`, canário aprovado e nenhuma migração pendente. Comparei as leituras (`GET`) guardadas logo antes do merge com as de depois do deploy. A lista, o resumo, as cobranças e a OS ficaram idênticos byte a byte. Os 4 PDFs (recibo individual, recibos agrupados, recibos individuais em lote e pendências) têm o mesmo texto, fora a linha da hora de emissão. |
