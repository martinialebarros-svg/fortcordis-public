# Plano

1. Calcular, com o verificador de tipos do TypeScript, os nomes que cada
   janela usa da tela. Esses nomes viram as props do componente, com o tipo
   que têm na tela.
2. Gerar por script cada componente com o texto literal do bloco. Cada
   componente importa só o que a janela usa. Em `page.tsx`, o bloco é trocado
   por `<Componente nome={nome} ... />`, no mesmo lugar.
3. Tirar de `page.tsx` os imports que só as janelas usavam.
4. Verificar:
   - a igualdade do texto de cada janela;
   - o `tsc`, o `eslint`, a suíte completa do `vitest` e o `next build`.
5. Comparar as duas versões, com os dois builds ligados à API do Stage por um
   repassador que só deixa passar `GET`:
   - percorrer o roteiro da etapa 1;
   - abrir cada janela pelo seu botão e comparar o texto e as imagens.
6. Depois do merge, conferir o deploy no Stage e repetir a comparação com o
   build da `stage` já mergeada.

## Rollback

É só organização de código no frontend, sem migração. Para desfazer, basta
reverter o merge.
