# Plano

1. Delimitar os blocos: o conteúdo das abas Minha Conta e Desempenho e os
   quatro cartões da aba Usuários.
2. Calcular com o TypeScript as variáveis de fora que cada bloco usa e os tipos
   delas, que viram as propriedades de cada componente.
3. Gerar por script cada componente com o texto do bloco dentro de `<>...</>`,
   trocar o bloco na página pelo componente e tirar da página os imports que
   ficaram sem uso.
4. Verificação: comparação por script do texto movido e do corpo da página,
   `tsc`, lint, Vitest completo e `next build`.
5. Conferência na tela antes do merge e de novo no Stage depois dele: o mesmo
   roteiro nas duas versões, com a API do Stage, só leitura. As rotas de
   administração, que a chave de API não acessa, respondem com dados fictícios
   no navegador do teste, iguais nas duas versões.

## Rollback

É só organização de código no frontend. Basta reverter o merge.
