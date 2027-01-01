# Plano

1. Mover por script, com o texto literal, as linhas dos tipos e das funções
   sem estado. Elas estão no alto de `page.tsx`, antes de `AgendaPage`.
   Acrescentar só `export` no começo de cada declaração.
2. Importar em `page.tsx` os nomes que a tela usa.
3. Verificar:
   - a igualdade das linhas movidas e do resto do arquivo;
   - o `tsc`, o `eslint`, a suíte completa do `vitest` (na `stage` e com a
     mudança) e o `next build`.
4. Comparar as duas versões. Subir localmente o build da `stage` e o da
   mudança, ligados à API do Stage por um repassador que só deixa passar
   `GET`. Percorrer a Agenda em seis endereços com o relógio fixo e comparar
   o texto e as imagens.
5. Depois do merge, conferir o deploy no Stage e repetir o percurso do passo 4
   com o build da `stage` já mergeada.

## Rollback

É só organização de código no frontend, sem migração. Para desfazer, basta
reverter o merge.
