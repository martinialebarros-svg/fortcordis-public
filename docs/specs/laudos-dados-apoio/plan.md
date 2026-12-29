# Plano

1. Mapear com a árvore de sintaxe do Python (`ast`) as dependências de cada
   nome de `laudos.py`, e quais rotas chegam a eles.
2. Listar os nomes que os testes substituem em `laudos`.
3. Escolher o grupo dos dados de apoio. Fechar o grupo pelas dependências e
   confirmar que nenhum membro chama um nome substituído pelos testes.
4. Mover o grupo por script para `app/services/laudo_dados_apoio.py`, com o
   texto literal. Reimportar os nomes em `laudos.py` e tirar os imports que
   ficaram sem uso.
5. Verificar:
   - comparação por `ast`;
   - `pyflakes` antes e depois;
   - `import app.main`;
   - suíte `pytest` completa, com Python 3.11 e variáveis sintéticas como no
     CI.
6. Conferir no Stage, só com leituras. Antes e depois do deploy, guardar e
   comparar:
   - as leituras de laudos da etapa 2;
   - `GET /laudos` filtrado por `data`, `tipo` e `search`, que passa por
     `_parse_filtro_data`;
   - `GET /laudos/{id}/pdf-original` do eletrocardiograma, que passa por
     `_extrair_pdf_externo_laudo`.

## Rollback

É só organização de código no backend, sem migração: basta reverter o merge.
