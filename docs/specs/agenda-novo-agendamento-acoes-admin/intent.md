# Intenção

Esta é a etapa 8 da divisão de `frontend/app/agenda/NovoAgendamentoModal.tsx`,
que tinha 2.695 linhas depois da etapa 7. Ela tira da janela dois grupos de
funções que não guardam estado próprio.

- **Ações administrativas do assistente**, que vão para o hook
  `novo-agendamento/useAcoesAdminAssistente.ts`:
  - `liberarFluxoManual`: recusar todas as ofertas;
  - `liberarFluxoRetroativoAdmin`: liberar o lançamento retroativo;
  - `registrarDesfechoSemAgendamento`: encerrar sem agendamento ou pedir
    exceção ao administrador;
  - `abrirExcecaoAdmin`, `concederExcecaoAdmin` e `revogarExcecaoAdmin`: a
    exceção administrativa de horário.
- **Confirmações pedidas ao salvar**, que vão para o hook
  `novo-agendamento/useConfirmacoesAgendamento.ts`:
  - `confirmarRevisaoReservaExpirada`;
  - `confirmarAgendamentoAgendaFechadaAdmin`;
  - `confirmarExcecaoConflitoAdmin`.

## Fora do escopo

- Qualquer mudança de comportamento, texto, layout ou chamada à API.
- As funções grandes que sobram: `buscarSugestoesHorario`,
  `buscarSugestaoProximidade` e `handleSubmit`.

## Risco

Baixo:
- O texto das nove funções é movido literalmente.
- Os dois hooks não têm estado nem efeito. Por isso, a posição em que são
  chamados não muda a ordem dos hooks da janela.
- **Hook das confirmações:** é chamado onde as funções estavam.
- **Hook das ações administrativas:** é chamado logo antes de
  `if (!isOpen) return null;`, depois dos valores derivados, porque uma das
  funções usa `totalSugestoes`, que só é calculado ali. As seis funções só
  são usadas pela parte visual da janela, então ficam definidas antes de
  qualquer uso, como antes.
