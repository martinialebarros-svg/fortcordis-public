# Plano

1. Listar com o TypeScript os nomes de fora que `handleSubmit` usa, com os
   tipos: 58 nomes da janela, todos declarados antes dela.
2. Mover o texto por script para `useSalvarAgendamento.ts`, trocar o trecho na
   janela pela chamada, no mesmo lugar, e tirar os imports que ficaram sem uso.
3. Verificar:
   - comparação por script do texto movido;
   - `tsc`, lint, Vitest completo e `next build`.
4. Conferir na tela, nas duas versões, contra a API do Stage só leitura:
   - os três roteiros das etapas anteriores (18 estados, ações do assistente e
     proximidade);
   - um roteiro novo do salvamento, que passa por estes casos:
     - edição salva sem mudanças;
     - edição com clínica e serviço trocados, salva;
     - edição com erro da API;
     - novo agendamento vazio;
     - novo agendamento preenchido, salvo;
     - primeira saída inviável.

   **Como o roteiro novo evita gravar no Stage:**
   - Para `PUT /agenda/{id}` e `POST /agenda`, o navegador do teste responde
     localmente: sucesso, erro 422 ou 409 de primeira saída inviável.
   - As demais gravações são bloqueadas.

   O conteúdo dos pedidos também é comparado. A conferência é repetida depois
   do merge.

## Rollback

É só organização de código no frontend: basta reverter o merge.
