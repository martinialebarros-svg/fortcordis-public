# Plano

1. Listar com o TypeScript os nomes de fora que cada grupo usa:
   - 20 nomes da janela para as ações administrativas;
   - só `fortinho` e `isAdmin` para as confirmações.
2. Mover o texto por script:
   - as seis ações para `useAcoesAdminAssistente.ts`;
   - as três confirmações para `useConfirmacoesAgendamento.ts`.

   Na janela, trocar os trechos pelas duas chamadas e tirar os imports que
   ficaram sem uso.
3. Verificar:
   - comparação por script do texto movido e do que sobrou na janela;
   - `tsc`, lint, Vitest completo e `next build`.
4. Conferir na tela, nas duas versões, contra a API do Stage só leitura:
   - o roteiro de 18 estados das etapas anteriores;
   - um roteiro novo das ações administrativas e das confirmações.

   **O que o roteiro novo cobre:**
   - **Exceção administrativa:** abrir, tentar conceder sem motivo, conceder
     e revogar.
   - **Encerramento sem agendamento:** a gravação é bloqueada.
   - **Ofertas do assistente:** gerar, depois recusar todas.
   - **Lançamento retroativo:** a janela é aberta num dia passado, sem
     ofertas.
   - **Confirmações ao salvar:** edição de um agendamento existente.

   **Como o roteiro evita gravar no Stage:**
   - Para as ofertas (`POST /agenda/assistente/ofertas`) e para o salvamento
     (`PUT /agenda/{id}`), o navegador do teste responde localmente. O
     salvamento recebe, em sequência: reserva expirada, conflito de
     deslocamento e erro.
   - Para o assistente funcionar, o navegador acrescenta coordenadas falsas às
     clínicas, só na resposta local.
   - As demais gravações são bloqueadas.

   **Limite:** `confirmarAgendamentoAgendaFechadaAdmin` só aparece quando a
   configuração da agenda tem o dia fechado, e não é alcançada pelo roteiro.
   Ela é coberta pela comparação literal do texto (AD-01).

   A conferência é repetida depois do merge.

## Rollback

É só organização de código no frontend: basta reverter o merge.
