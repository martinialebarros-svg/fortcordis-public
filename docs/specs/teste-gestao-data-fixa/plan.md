# Plano

1. Reproduzir a falha em 1º de janeiro de 2027 com
   `npx vitest run app/gestao/page.test.tsx`.
2. Trocar a data fixa do recorte diferente por uma do passado, que nunca
   coincide com o dia atual.
3. Rodar de novo o arquivo de teste e o `eslint` nele.
4. Depois do merge, conferir que o deploy da `stage` volta a passar.

## Rollback

Reverter o commit.
