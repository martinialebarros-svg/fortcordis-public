# Plano

1. Listar com o TypeScript os nomes de fora que `buscarSugestoesHorario` usa:
   25 nomes da janela, todos declarados antes dela.
2. Mover o texto por script para `useBuscarSugestoesHorario.ts`, trocar o
   trecho na janela pela chamada e tirar o import que ficou sem uso.
3. Verificar:
   - comparação por script do texto movido e do que sobrou na janela;
   - `tsc`, lint, Vitest completo e `next build`.
4. Conferir na tela, nas duas versões, contra a API do Stage só leitura:
   - **Roteiro de 18 estados:** inclui "Gerar melhor oferta" com a clínica do
     Stage, que mostra o aviso de dados incompletos.
   - **Roteiro da etapa 8:** gera duas ofertas e as recusa, e depois gera zero
     ofertas num dia passado. O navegador do teste responde localmente ao
     `POST /agenda/assistente/ofertas`, e o conteúdo enviado nesse pedido
     também é comparado.

   A conferência é repetida depois do merge.

## Rollback

É só organização de código no frontend: basta reverter o merge.
