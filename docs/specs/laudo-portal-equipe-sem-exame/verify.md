# Verificação

Base: `stage` em `bf48a43`. Python 3.11.18, a partir de `backend/`:
`DATABASE_URL=sqlite:// SECRET_KEY=<sintético> PYTHONPATH=tests python -m pytest tests`.

| Critério | Status | Evidência |
| --- | --- | --- |
| EQ-01 | aprovado localmente | `test_equipe_de_laudo_sem_exame_responde_200_com_lista_vazia`: `GET /api/v1/laudos/{id}/portal/equipe` pelo `TestClient` responde 200 com `[]`. |
| EQ-02 | aprovado localmente | `test_equipe_de_laudo_nao_liberado_responde_200_com_lista_vazia`: o teste confirma antes que o laudo liberado sugere o parceiro 6 da equipe. Depois põe o status em `Rascunho`, e a rota responde 200 com `[]`. |
| EQ-03 | aprovado localmente | Com a correção revertida, os dois falham: o sem exame com `AttributeError` em `exame.id`, que dá 500, e o não liberado com `AttributeError: 'NoneType' object has no attribute 'paciente_id'`. Com a correção, os 11 testes do arquivo passam. |
| EQ-04 | aprovado localmente | Suíte inteira: 3.046 aprovados e 217 pulados. A base `stage` tem 3.044 aprovados e 217 pulados; a diferença são os 2 testes novos. Numa primeira rodada, 2 testes de `test_push_scheduler_service.py` falharam e não se repetiram, nem sozinhos nem na rodada seguinte, com ou sem a correção. Eles usam o relógio real e o lock do agendador, e não tocam em laudos. |
| EQ-05 | aprovado pela API | Merge em `stage` (`e5458c6`), deploy de Stage concluído (run 52886004229, job `deploy-stage` às 02:52 UTC de 2026-12-31). `GET /api/v1/laudos/{id}/portal/equipe` em todos os 36 laudos do Stage, só leitura. Antes do merge: 27 respondiam 500 (26 `Finalizado` e 1 `Rascunho`) e 9 respondiam 200 (`Liberado no portal`). Depois do deploy: os 36 respondem 200, e os 27 não liberados devolvem `[]`. O diálogo "Avisar por WhatsApp" só mostra erro quando essa chamada falha, porque o `catch` do `AvisoWhatsAppDialog.tsx` é o único ponto que preenche a mensagem. A tela não foi aberta no navegador. |

Os 27 laudos que davam 500 no Stage são todos não liberados. O que disparava o erro neles era o guarda de status, que não retornava, independentemente de terem exame. A correção dos dois guardas cobre esse caso e o do laudo sem exame.
