# Plano

1. Delimitar os seis blocos da parte de data e hora da janela.
2. Calcular com o TypeScript as variáveis de fora que cada bloco usa e os seus
   tipos. Elas viram as propriedades do componente. Os tipos literais de texto
   (título, descrição e rótulo do assistente) ficam como `string`.
3. Gerar por script cada componente com o texto do bloco dentro de `<>...</>`,
   trocar o bloco na janela pelo componente e retirar da janela os imports que
   ficaram sem uso.
4. Verificar: comparação por script do texto movido e do corpo da janela,
   `tsc`, lint, Vitest completo e `next build`.
5. Conferir na tela antes do merge e de novo no Stage depois dele, com o mesmo
   roteiro da etapa 2 nas duas versões, contra a API do Stage e só leitura.

## Rollback

É só organização de código no frontend: basta reverter o merge.
