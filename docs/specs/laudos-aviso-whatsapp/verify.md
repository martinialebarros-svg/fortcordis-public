# Verificação

Base: `stage` em `2c5339c`. `laudos.py` passou de 4.089 para 3.922 linhas, e
`laudo_aviso_whatsapp.py` tem 208.

| Critério | Status | Evidência |
| --- | --- | --- |
| LW-01 | aprovado localmente | Um script com `ast` confere que os 14 nomes estão em `laudo_aviso_whatsapp.py` com o texto idêntico ao original e que todas as demais definições de `laudos.py` ficaram idênticas. Sem contar linhas em branco, `laudos.py` perdeu só as linhas movidas e ganhou só o import do módulo novo. O único comentário movido é o de duas linhas que explica `DESTINO_AVISO_CLINICA`, logo acima da constante. |
| LW-02 | aprovado localmente | `pyflakes` não aponta nada no módulo novo. Em `laudos.py`, aponta o mesmo que antes, mais uma reexportação sem uso local (`_normalized_whatsapp_numbers`), que é intencional. Com Python 3.11, `import app.main` carrega sem erro. |
| LW-03 | aprovado localmente | `pytest` completo do backend, com Python 3.11 e as variáveis do CI (`DATABASE_URL=sqlite://`, `SECRET_KEY` sintético, `FORTCORDIS_PROCESS_ROLE=api`, `PYTHONPATH=tests`): **antes**, 3.044 aprovados e 217 pulados; **depois**, os mesmos 3.044 aprovados e 217 pulados, sem erro. Sem `FORTCORDIS_PROCESS_ROLE=api`, a suíte trava com falha de segmentação, antes e depois da mudança. Os workers de segundo plano sobem e disputam o banco em memória dos testes. O CI sempre define essa variável. Nenhum teste foi alterado. |
| LW-04 | aprovado localmente | Para os 14 nomes, `laudos.<nome>` é o mesmo objeto que `laudo_aviso_whatsapp.<nome>`. |
| LW-05 | pendente | Antes do deploy, guardei as mesmas 118 respostas de leitura do Stage da etapa 3, inclusive `/laudos/{id}/portal/equipe` dos 36 laudos: 27 respondem 500 (erro antigo, tratado à parte) e 9 respondem `[]`. Em duas capturas seguidas, nada variou. |
