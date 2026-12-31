# Verificação

Base: `stage` em `bf48a43`. Python 3.11.18, a partir de `backend/`:
`DATABASE_URL=sqlite:// SECRET_KEY=<sintético> PYTHONPATH=tests python -m pytest tests`.

| Critério | Status | Evidência |
| --- | --- | --- |
| EQ-01 | aprovado localmente | `test_equipe_de_laudo_sem_exame_responde_200_com_lista_vazia`: `GET /api/v1/laudos/{id}/portal/equipe` pelo `TestClient` responde 200 com `[]`. |
| EQ-02 | aprovado localmente | `test_equipe_de_laudo_nao_liberado_responde_200_com_lista_vazia`: o teste confirma antes que o laudo liberado sugere o parceiro 6 da equipe. Depois põe o status em `Rascunho`, e a rota responde 200 com `[]`. |
| EQ-03 | aprovado localmente | Com a correção revertida, os dois falham: o sem exame com `AttributeError` em `exame.id`, que dá 500, e o não liberado com `AttributeError: 'NoneType' object has no attribute 'paciente_id'`. Com a correção, os 11 testes do arquivo passam. |
| EQ-04 | aprovado localmente | Suíte inteira: 3.046 aprovados e 217 pulados. A base `stage` tem 3.044 aprovados e 217 pulados; a diferença são os 2 testes novos. Numa primeira rodada, 2 testes de `test_push_scheduler_service.py` falharam e não se repetiram, nem sozinhos nem na rodada seguinte, com ou sem a correção. Eles usam o relógio real e o lock do agendador, e não tocam em laudos. |
| EQ-05 | pendente | Conferir no Stage depois do merge, só leitura. |
