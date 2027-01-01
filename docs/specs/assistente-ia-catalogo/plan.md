# Plano

1. Mapear com `ast` as dependências de cada nome de `assistente_ia_tools.py`
   e quais deles os testes substituem: `registrar_auditoria`,
   `_validate_appointment_candidate` e `execute_tool`.
2. Escolher o catálogo de ferramentas. É um grupo sem dependências locais, que
   nenhum teste substitui.
3. Mover o grupo por script, com o texto literal, para
   `app/services/assistente_ia_catalogo.py` e reimportar os nomes.
4. Verificar:
   - comparação por `ast`;
   - `pyflakes` antes e depois;
   - `import app.main` e identidade dos objetos;
   - suíte `pytest` completa antes e depois, com as variáveis do CI.
5. Conferir no Stage só com leituras: guardar antes do deploy as 21 leituras
   da API do assistente e comparar depois.

## Observação

O catálogo é usado de fato quando alguém conversa com o assistente
(`POST /assistente-ia/chat`), e cada conversa chama o provedor de IA. A
conferência no Stage só faz leituras. Ela confirma que o servidor sobe e que
as leituras do assistente respondem como antes. A conversa com ferramentas
fica coberta pela suíte do backend, por exemplo `test_assistente_ia_admin.py`
e `test_assistente_ia_evals.py`.

## Rollback

É só organização de código no backend, sem migração: basta reverter o merge.
