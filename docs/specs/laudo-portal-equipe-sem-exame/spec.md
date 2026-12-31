# Especificação

Em `sugerir_equipe_laudo`:

- Laudo inexistente: segue respondendo 404.
- Laudo cujo status não é de liberação no portal
  (`is_portal_released_status(..., kind="laudo")` falso): responde **200 com
  `[]`**, sem consultar exame nem equipe.
- Laudo liberado sem exame vinculado: responde **200 com `[]`**.
- Os demais casos ficam como estão.

Muda um comportamento além do 500: um laudo não liberado que tem exame e
equipe no agendamento deixava de responder `[]` e listava a equipe. Agora
responde `[]`, como os guardas pretendiam.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| EQ-01 | `GET /api/v1/laudos/{id}/portal/equipe` de um laudo liberado sem exame responde 200 com `[]`. |
| EQ-02 | A mesma rota, para um laudo não liberado que tem exame e equipe no agendamento, responde 200 com `[]`. |
| EQ-03 | Os testes de EQ-01 e EQ-02 falham sem a correção e passam com ela. |
| EQ-04 | A suíte do backend passa inteira com Python 3.11. |
| EQ-05 | No Stage, depois do merge, a rota responde 200 para os laudos sem exame, e o diálogo "Avisar por WhatsApp" abre nesses laudos sem erro. |
