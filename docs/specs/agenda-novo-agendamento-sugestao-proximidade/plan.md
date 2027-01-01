# Plano

1. Listar com o TypeScript os nomes de fora que `buscarSugestaoProximidade`
   usa: 31 nomes da janela, quatro deles declarados depois dela.
2. Confirmar que a função só é usada dentro do efeito de proximidade, sem
   aparecer na lista de dependências dele, e escolher como ponto da chamada o
   lugar logo depois de `buscarSugestoesOperacionais`.
3. Mover o texto por script para `useSugestaoProximidade.ts`, trocar o trecho
   na janela pela chamada e tirar os imports que ficaram sem uso.
4. Verificar:
   - comparação por script do texto movido e do que sobrou na janela;
   - `tsc`, lint, Vitest completo e `next build`.
5. Conferir na tela, nas duas versões, contra a API do Stage só leitura:
   - o roteiro de 18 estados e o roteiro das ações do assistente das etapas
     anteriores;
   - um roteiro novo da proximidade, que abre a edição de um agendamento,
     troca a clínica e o serviço e passa por três casos:
     - sugestão dentro do limite, aceita;
     - sugestão acima do limite, recusada;
     - resposta sem sugestão.

   **Como o roteiro novo evita gravar no Stage:**
   - Para `POST /agenda/sugestao-proximidade` e
     `POST /agenda/sugestoes-horario`, o navegador do teste responde
     localmente.
   - Para o assistente funcionar, o navegador acrescenta coordenadas falsas às
     clínicas, só na resposta local.
   - As demais gravações são bloqueadas.

   O conteúdo dos pedidos também é comparado. A conferência é repetida depois
   do merge.

## Rollback

É só organização de código no frontend: basta reverter o merge.
