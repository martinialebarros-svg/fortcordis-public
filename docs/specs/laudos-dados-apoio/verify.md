# Verificação

Base: `stage` em `7d41339`. `laudos.py` passou de 4.457 para 4.089 linhas, e
`laudo_dados_apoio.py` tem 424.

| Critério | Status | Evidência |
| --- | --- | --- |
| LD-01 | aprovado localmente | Um script com `ast` confere que os 24 nomes estão em `laudo_dados_apoio.py` com o texto idêntico ao original e que todas as demais definições de `laudos.py` ficaram idênticas. Sem contar linhas em branco, `laudos.py` perdeu só as linhas movidas e os imports que ficaram sem uso (`date`, `unicodedata`, `ZoneInfo`, `alteracoes_idade`), e ganhou só o import do módulo novo. Nenhum comentário foi movido. |
| LD-02 | aprovado localmente | `pyflakes` não aponta nada no módulo novo. Em `laudos.py`, aponta o mesmo que antes, mais as reexportações sem uso local, que são intencionais (ver LD-04). Com Python 3.11, `import app.main` carrega sem erro. |
| LD-03 | aprovado localmente | `pytest` completo do backend, com Python 3.11, `DATABASE_URL=sqlite://`, `SECRET_KEY` sintético e `PYTHONPATH=tests`. **Antes** (na `stage` depois da etapa 2): 3.044 aprovados, 217 pulados. **Depois:** os mesmos 3.044 aprovados e 217 pulados, sem erro. Numa rodada anterior, dois testes de `test_push_scheduler_service.py` falharam. Eles passam isolados, com e sem a mudança, e passaram na rodada seguinte. A falha é intermitente e não tem a ver com laudos: a função testada desiste quando a trava global do agendador está ocupada, e o worker de segundo plano disputa essa trava. Fica registrada como tarefa à parte. Nenhum teste foi alterado. |
| LD-04 | aprovado localmente | Para os 24 nomes, `laudos.<nome>` é o mesmo objeto que `laudo_dados_apoio.<nome>`. Os testes que substituem `_resolver_ou_criar_paciente` e `_extrair_pdf_externo_laudo` em `laudos` passam sem mudança. |
| LD-05 | pendente | Antes do deploy, guardei 118 respostas de leitura do Stage: as 111 da etapa 2, a lista filtrada por 4 datas, por tipo e por busca, e o PDF original do eletrocardiograma, com 1,1 MB. Em duas capturas seguidas, só variou `/laudos/pendentes`, por causa do contador `horas_uteis_decorridas`. |
