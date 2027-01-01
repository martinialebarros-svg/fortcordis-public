# Plano

1. Listar, com uma busca que pega chamadas quebradas em várias linhas, todos
   os nomes que os testes substituem em `ordens_servico`.
2. Montar o grupo do PDF de recibos com os formatadores que ele usa. Tirar
   dele `_gerar_pdf_cobranca_pendencias`, que os testes substituem.
3. Mover o grupo por script, com o texto literal. O script reaproveita os
   imports originais que o código movido usa.
4. Tirar de `ordens_servico.py` os imports que ficaram sem uso, depois de
   conferir que ninguém os busca lá.
5. Verificar:
   - a comparação por `ast`;
   - o `pyflakes` antes e depois;
   - `import app.main` e a identidade dos objetos, inclusive no portal;
   - a suíte `pytest` completa, na `stage` e com a mudança.
6. Conferir no Stage, só com leituras: guardar antes do deploy a lista, o
   resumo, as cobranças, uma OS e quatro PDFs (recibo individual, recibos
   agrupados, recibos individuais em lote e pendências), e comparar depois.

## Rollback

É só organização de código no backend, sem migração. Para desfazer, basta
reverter o merge.
