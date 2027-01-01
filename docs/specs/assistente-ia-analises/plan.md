# Plano

1. Mapear com `ast` o fechamento de dependências das 4 análises. Elas puxam
   funções auxiliares que o resto do arquivo também usa.
2. Separar o resultado em dois grupos:
   - a base comum, com os auxiliares do topo do arquivo;
   - as análises, com os auxiliares exclusivos delas.
3. Mover os dois grupos por script, com o texto literal. O script gera os
   imports de cada módulo a partir dos imports originais que o código movido
   usa. O módulo de análises importa da base o que precisa.
4. Tirar de `assistente_ia_tools.py` os imports que ficaram sem uso, depois
   de conferir que ninguém os busca lá.
5. Verificar:
   - a comparação por `ast`;
   - o `pyflakes` antes e depois;
   - `import app.main` e a identidade dos objetos;
   - a suíte `pytest` completa, com as variáveis do CI.
6. Conferir no Stage, só com leituras: guardar antes do deploy as 21 leituras
   da API do assistente e comparar depois.

## Observação

As análises só rodam quando alguém conversa com o assistente, e a conversa
chama o provedor de IA. A conferência no Stage só faz leituras e confirma que
o servidor sobe e responde como antes. As análises em si ficam cobertas pela
suíte do backend, por exemplo `test_assistente_ia_admin.py` e
`test_assistente_ia_evals.py`.

## Rollback

É só organização de código no backend, sem migração. Para desfazer, basta
reverter o merge.
