# Plano

1. Listar os nomes que os testes substituem em `ordens_servico` e marcar quem
   os chama, direta ou indiretamente.
2. Descartar os envios pelo WhatsApp, que chamam nomes substituídos, e montar
   o grupo da montagem do recibo, com as dependências necessárias para não
   criar importação circular.
3. Mover o grupo por script, com o texto literal.
4. Tirar de `ordens_servico.py` os imports que ficaram sem uso, depois de
   conferir que ninguém os busca lá.
5. Verificar:
   - a comparação por `ast`;
   - o `pyflakes` antes e depois;
   - `import app.main` e a identidade dos objetos, inclusive no portal;
   - a suíte `pytest` completa, na `stage` e com a mudança.
6. Conferir no Stage, só com leituras: repetir a captura da etapa 1 antes do
   deploy e comparar depois.

## Rollback

É só organização de código no backend, sem migração. Para desfazer, basta
reverter o merge.
