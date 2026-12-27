# Plano

1. Rever com o TypeScript o que cada declaração da janela usa. Escolher dois
   grupos com poucas dependências e sem efeitos: endereço do tutor e edição do
   WhatsApp do destinatário.
2. Mover por script o texto de cada estado e de cada função para o hook do
   seu grupo. Trocar os blocos na janela pelas chamadas dos hooks e retirar os
   imports que ficaram sem uso.
3. Verificar:
   - comparação por script do texto movido e do que sobrou na janela;
   - `tsc`, lint, Vitest completo e `next build`.
4. Conferir na tela, nas duas versões e contra a API do Stage só leitura:
   - o roteiro de 18 estados das etapas anteriores;
   - um roteiro novo de endereço e WhatsApp. O navegador do teste bloqueia as
     gravações (georreferenciar e salvar contato), então elas nunca chegam ao
     Stage.

   Repetir a conferência depois do merge.

## Rollback

É só organização de código no frontend: basta reverter o merge.
