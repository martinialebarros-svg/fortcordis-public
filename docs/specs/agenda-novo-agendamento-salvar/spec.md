# Especificação

## Estrutura resultante

- **`useSalvarAgendamento(entrada)`**
  - Recebe um objeto com os 58 nomes da janela que a função usa:
    - as props `agendamento`, `pedidoWhatsApp`, `agendaSemanal`,
      `agendaFeriados`, `agendaExcecoes`, `isAdmin`, `onSuccess`, `onClose`,
      `defaultDate` e `defaultTime`;
    - `fortinho`, `formData`, `setFormData` e os estados e setters do
      assistente, da proximidade e da mensagem pós-criação;
    - os indicadores calculados (`isEditando`, `statusFormulario`,
      `atendimentoDomiciliar`, `excecaoManualAtiva`, georreferenciamento e
      divergência do WhatsApp);
    - as funções auxiliares, como `obterDuracaoServicoSelecionado`, as três
      confirmações, `construirMensagemAgendaPosCriacao`,
      `parseAgendamentoInicio` e `resetFluxoAssistente`.
  - Devolve `handleSubmit`.
- **Na janela**
  - `handleSubmit` é obtida no mesmo lugar onde a função estava.
  - A janela deixa de importar `validarHorarioAgendamento`,
    `agoraFortalezaIso`, `toApiDateTime`, `extrairConflitoDeslocamento`,
    `extrairReservaExpirada` e `motivoAgendaFechadaConfirmavel`, que só essa
    função usava.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| AS-01 | `handleSubmit` aparece uma vez em `useSalvarAgendamento.ts`, com o texto original, e não continua na janela. Fora isso, a janela só muda no import do hook, nos imports removidos e na chamada. |
| AS-02 | `tsc --noEmit` e `eslint --max-warnings=0` passam, sem nome novo sem uso e sem caminho absoluto de máquina. |
| AS-03 | A suíte Vitest passa inteira, sem teste alterado. |
| AS-04 | `next build` conclui e gera `/agenda`. |
| AS-05 | Com a API do Stage em modo só leitura e o salvamento respondido localmente, a janela aparece e salva igual na versão anterior e nesta. Casos conferidos: edição salva sem mudanças; edição com clínica e serviço trocados; edição com erro da API; novo agendamento vazio; novo agendamento preenchido, salvo; e primeira saída inviável. O conteúdo dos pedidos de salvamento também é o mesmo. |
