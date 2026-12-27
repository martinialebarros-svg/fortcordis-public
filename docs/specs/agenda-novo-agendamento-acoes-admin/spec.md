# Especificação

## Estrutura resultante

- **`useAcoesAdminAssistente(entrada)`**
  - Recebe um objeto com os 20 nomes que as seis funções usavam:
    - `onClose`, `isAdmin` e `fortinho`;
    - os estados e setters do assistente;
    - `formData`, `isEditando` e `atendimentoDomiciliar`;
    - `resetFluxoAssistente`, `destinoOperacionalAtualLabel` e
      `totalSugestoes`.
  - Devolve as seis funções.
- **`useConfirmacoesAgendamento(fortinho, isAdmin)`**
  - Devolve as três confirmações.
- **Na janela**
  - As confirmações são obtidas onde estavam.
  - As ações administrativas são obtidas logo antes de
    `if (!isOpen) return null;`.
  - A janela deixa de importar os tipos `ConflitoDeslocamentoDetail` e
    `ReservaExpiradaDetail`, que só as confirmações usavam.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| AD-01 | As seis ações aparecem uma vez em `useAcoesAdminAssistente.ts` e as três confirmações uma vez em `useConfirmacoesAgendamento.ts`, com o texto original. Nenhuma delas continua na janela. Fora isso, a janela só muda nos imports e nas duas chamadas. |
| AD-02 | `tsc --noEmit` e `eslint --max-warnings=0` passam, sem nome novo sem uso e sem caminho absoluto de máquina. |
| AD-03 | A suíte Vitest passa inteira, sem teste alterado. |
| AD-04 | `next build` conclui e gera `/agenda`. |
| AD-05 | Com a API do Stage em modo só leitura, a janela aparece igual na versão anterior e nesta, e as ações se comportam igual nas duas. Ações conferidas: a exceção administrativa (abrir, conceder sem motivo, conceder e revogar), encerrar sem agendamento, recusar todas as ofertas, o lançamento retroativo e as confirmações de reserva expirada e de conflito de deslocamento ao salvar. |
