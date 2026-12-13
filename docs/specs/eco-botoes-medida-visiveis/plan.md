# Plano — botões +/− das medidas do eco visíveis

1. Adicionar `min-w-0` ao `input` do `MedidaInput` nos dois editores.
2. Antes do merge: no Stage, aplicar a mesma classe pela página aberta e contar
   os botões clicáveis (teste de clique do Playwright) em 1024, 1280, 1440 e
   1920 px, com e sem a classe.
3. Rodar a suíte Vitest, `tsc` e o lint dos arquivos alterados.
4. Depois do deploy em Stage: repetir a contagem no código publicado e conferir
   em 390 px.

## Rollback

Reverter o PR.
