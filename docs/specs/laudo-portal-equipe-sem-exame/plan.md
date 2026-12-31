# Plano

1. Trocar `membros = []` por `return []` nos dois guardas de
   `sugerir_equipe_laudo` (`backend/app/api/v1/endpoints/laudos.py`).
2. Em `backend/tests/test_laudo_portal_whatsapp_seletor.py`, adicionar dois
   testes que chamam a rota real por `TestClient` (dependências de banco e de
   usuário substituídas): laudo sem exame e laudo não liberado com equipe.
3. Confirmar que os dois testes falham sem a correção e rodar a suíte inteira
   do backend com Python 3.11.
4. PR para `stage`. Depois do merge, conferir EQ-05 no Stage (só leitura).

## Rollback

Reverter o merge. Volta o 500, sem efeito em dados: a rota só lê.
