# Verificação

Base: `stage` em `bf48a43`. `laudos.py` passou de 4.844 para 4.457 linhas, e
`laudo_portal_liberacao.py` tem 429.

| Critério | Status | Evidência |
| --- | --- | --- |
| LP-01 | aprovado localmente | Um script com `ast` confere que os 13 nomes estão em `laudo_portal_liberacao.py` com o texto idêntico ao original e que todas as demais definições de `laudos.py` ficaram idênticas. Sem contar linhas em branco, `laudos.py` perdeu só as linhas movidas e o import `PortalPartnerClinicLink`, e ganhou só o import do módulo novo. Nenhum comentário foi movido. |
| LP-02 | aprovado localmente | `pyflakes` não aponta nada no módulo novo. Em `laudos.py`, aponta exatamente o mesmo que antes da mudança. Com Python 3.11, `import app.main` carrega sem erro. |
| LP-03 | aprovado localmente | `pytest` completo do backend, com Python 3.11, `DATABASE_URL=sqlite://`, `SECRET_KEY` sintético e `PYTHONPATH=tests`: **antes** (na `stage` depois da etapa 1), 3.044 aprovados, 217 pulados e nenhum erro; **depois**, os mesmos 3.044 aprovados e 217 pulados, sem erro. Nenhum teste foi alterado. |
| LP-04 | aprovado localmente | Para os 13 nomes, `laudos.<nome>` é o mesmo objeto que `laudo_portal_liberacao.<nome>`. Os testes que substituem `_serialize_portal_release_state` e `_veterinarios_destinatarios_do_laudo` em `laudos` passam sem mudança. |
| LP-05 | pendente | Antes do deploy, guardei 111 respostas de leitura do Stage: 36 laudos (cada um com `/laudos/{id}`, `/comparacao-anterior` e `/portal/equipe`) e as listagens. Duas capturas seguidas deram arquivos idênticos. Em 27 laudos sem exame, `/portal/equipe` já respondia 500 antes da mudança; o erro fica registrado à parte e a comparação o inclui como está. |
