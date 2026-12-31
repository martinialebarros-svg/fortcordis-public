# Plano

1. Listar, com uma busca que pega chamadas quebradas em várias linhas, todos
   os nomes que os testes substituem em `assistente_ia_tools` e nos
   submódulos dele.
2. Marcar quem chama, direta ou indiretamente, um desses nomes. O grupo é o
   das funções restantes que ficam fora dessa marca.
3. Mover o grupo por script, com o texto literal. O script reaproveita os
   imports originais que o código movido usa, e os nomes da base vêm de
   `assistente_ia_tool_base`.
4. Conferir com `pyflakes` se algum import de `assistente_ia_tools.py` ficou
   sem uso.
5. Verificar:
   - a comparação por `ast`;
   - o `pyflakes` antes e depois;
   - `import app.main` e a identidade dos objetos;
   - a suíte `pytest` completa, na `stage` e com a mudança.
6. Conferir no Stage, só com leituras: guardar antes do deploy as 21 leituras
   da API do assistente e comparar depois.

## Rollback

É só organização de código no backend, sem migração. Para desfazer, basta
reverter o merge.
