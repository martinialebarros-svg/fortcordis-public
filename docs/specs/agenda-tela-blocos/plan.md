# Plano

1. Calcular, com o verificador de tipos do TypeScript, os nomes que cada bloco
   usa da tela. Esses nomes viram as props do componente, com o mesmo tipo que
   têm na tela.
2. Gerar cada componente por script, com o texto literal do bloco e só os
   imports de que ele precisa. Em `page.tsx`, trocar o bloco por
   `<Componente nome={nome} ... />`, no mesmo lugar.
3. Tirar de `page.tsx` os imports que só os blocos usavam.
4. Verificar:
   - que o texto de cada bloco ficou igual;
   - o `tsc`, sem o cache incremental;
   - o `eslint`;
   - a suíte completa do `vitest`, na `stage` e com a mudança;
   - o `next build`.
5. Comparar as duas versões no navegador: o roteiro das telas da etapa 1 e o
   roteiro das janelas da etapa 2. Esse segundo roteiro clica nos botões da
   lista, que agora ficam no componente novo.
6. Depois do merge, conferir o deploy no Stage e repetir a comparação com o
   build da `stage` já mergeada.

## Rollback

A mudança só reorganiza código do frontend e não tem migração. Para desfazer,
basta reverter o merge.
