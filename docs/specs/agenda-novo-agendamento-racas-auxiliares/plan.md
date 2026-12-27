# Plano

1. Listar com o TypeScript as declarações do corpo da janela e o que cada uma
   usa. Separar as funções que não usam estado, propriedades nem outras
   declarações da janela, e o grupo de raças.
2. Mover por script o texto de cada função para `utilitarios.ts`, com
   `export`, e o grupo de raças para `useRacasAnimal.ts`. Trocar os estados de
   raça na janela pela chamada do hook e retirar os imports que ficaram sem uso.
3. Verificar:
   - comparação por script do texto movido e do que sobrou na janela;
   - `tsc`, lint, Vitest completo e `next build`.
4. Conferir na tela, nas duas versões e contra a API do Stage só leitura:
   - o roteiro de 18 estados das etapas anteriores;
   - um roteiro novo de raças, que só grava no navegador do teste.

   Repetir a conferência depois do merge.

## Rollback

É só organização de código no frontend: basta reverter o merge.
