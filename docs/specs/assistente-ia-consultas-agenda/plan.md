# Plano

1. Listar, com uma busca que pega chamadas quebradas em várias linhas, todos
   os nomes que os testes substituem em `assistente_ia_tools` e nos
   submódulos dele.
2. Montar o grupo das ferramentas de consulta, com os auxiliares de que elas
   dependem, e tirar dele quem usa um nome substituído pelos testes. Nessa
   etapa saiu `consultar_deslocamento_clinicas`.
   - Na primeira tentativa, a busca só olhava chamadas numa linha e deixou
     passar a substituição de `obter_ou_criar_deslocamento` e
     `serialize_deslocamento`.
   - A suíte acusou a falha em
     `test_deslocamento_entre_clinicas_reutiliza_matriz_logistica`, e a
     função ficou no módulo original.
3. Mover o grupo por script, com o texto literal. O script reaproveita os
   imports originais que o código movido usa, e os nomes da base vêm de
   `assistente_ia_tool_base`.
4. Tirar de `assistente_ia_tools.py` os imports que ficaram sem uso, depois
   de conferir que ninguém os busca lá.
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
