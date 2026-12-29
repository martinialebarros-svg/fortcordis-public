# Verificação

Base: `stage` em `af7b2c4`. `laudos.py` passou de 5.213 para 4.844 linhas, e
`laudo_conteudo_clinico.py` tem 407.

| Critério | Status | Evidência |
| --- | --- | --- |
| LC-01 | aprovado localmente | Um script com `ast` confere que os 20 nomes estão em `laudo_conteudo_clinico.py` com o texto idêntico ao original e que todas as demais definições de `laudos.py` ficaram idênticas. Sem contar linhas em branco, `laudos.py` perdeu só as linhas movidas e os imports que ficaram sem uso (`ECHO_DIASTOLIC_CANONICAL_KEYS`, `HP_MEASUREMENT_KEYS`, `encode_pulmonary_measurement` e `List`), e ganhou só o import do módulo novo. Nenhum comentário foi movido. |
| LC-02 | aprovado localmente | No módulo novo, uma checagem com `ast` não encontra nenhum nome sem definição (`DEFAULT_ASPECTS` é importado dentro da própria função), e `pyflakes` não aponta nada. Em `laudos.py`, `pyflakes` aponta o mesmo que antes, mais seis reexportações sem uso local, que são intencionais (ver LC-04). Com Python 3.11, como no CI, `import app.main` carrega sem erro. |
| LC-03 | aprovado localmente | `pytest` completo do backend, com Python 3.11, `DATABASE_URL=sqlite://`, `SECRET_KEY` sintético e `PYTHONPATH=tests`: **antes**, 3.044 aprovados, 217 pulados e nenhum erro; **depois**, os mesmos 3.044 aprovados e 217 pulados, sem erro. Nenhum teste foi alterado. |
| LC-04 | aprovado localmente | Para os 20 nomes, `laudos.<nome>` é o mesmo objeto que `laudo_conteudo_clinico.<nome>`. Os testes que usam `patch("app.api.v1.endpoints.laudos.<nome>")`, inclusive `test_pdf_laudo_low_weight.py`, que substitui `_extrair_ecocardiograma_cabecalho_de_anexos` e `_extrair_pressao_arterial_de_anexos`, passam sem mudança. |
| LC-05 | pendente | Antes do deploy, guardei as respostas de leitura do Stage para os 36 laudos (31 de ecocardiograma, 4 de ultrassonografia abdominal e 1 de eletrocardiograma; o Stage não tem laudo de pressão arterial) e para as listagens. Duas capturas seguidas deram arquivos idênticos byte a byte. A comparação com as respostas depois do deploy fica registrada à parte. |
