# Plano

1. Rever com o TypeScript o que cada declaração usa:
   - os estados e as ações da mensagem só dependem uns dos outros;
   - o bloco da tela só usa esses nomes, mais `isEditando` e `onClose`.
2. Mover por script:
   - o texto dos estados e das ações para `useMensagemAgendaCriada.ts`;
   - o corpo do bloco `if (mensagemAgendaCriada)` para
     `TelaMensagemAgendaCriada.tsx`.

   Depois, trocar os trechos na janela pela chamada do hook e pelo uso do
   componente, e retirar os imports que ficaram sem uso.
3. Verificar:
   - comparação por script do texto movido e do que sobrou na janela;
   - `tsc`, lint, Vitest completo e `next build`.
4. Conferir na tela, nas duas versões e contra a API do Stage só leitura:
   - o roteiro de 18 estados das etapas anteriores;
   - um roteiro novo da tela de mensagem.

   **Como o roteiro novo chega à tela de mensagem sem gravar nada:**
   - ele abre a edição de um agendamento existente e salva;
   - o navegador do teste responde localmente à gravação (`PUT /agenda/{id}`),
     e ela nunca chega ao Stage;
   - para liberar a escolha e o envio, o navegador acrescenta dois WhatsApps
     falsos à clínica na resposta da lista de clínicas, só no teste;
   - as outras gravações, inclusive o envio do modelo, são bloqueadas.

   Repetir a conferência depois do merge.

## Rollback

É só organização de código no frontend: basta reverter o merge.
