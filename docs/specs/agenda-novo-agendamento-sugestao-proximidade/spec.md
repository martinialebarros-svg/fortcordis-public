# Especificação

## Estrutura resultante

- **`useSugestaoProximidade(entrada)`**
  - Recebe um objeto com os 31 nomes da janela que a função usa:
    - `agendamento`, `fortinho`, `clinicas`, `tutorSelecionado` e
      `tutorPanorama`;
    - os estados e setters do assistente e da proximidade;
    - `popupProximidadeHistoricoRef` e `sequenciaConsultaProximidadeRef`;
    - `preferenciaResolvida`, `formData` e `setFormData`;
    - `excecaoManualAtiva`, `tutorSelecionadoOption`,
      `tutorSelecionadoGeorreferenciado`, `obterDuracaoServicoSelecionado` e
      `buscarSugestoesOperacionais`.
  - Devolve `buscarSugestaoProximidade`.
- **Na janela**
  - A função é obtida logo depois de `buscarSugestoesOperacionais`.
  - A janela deixa de importar `LIMITE_MINUTOS_PROXIMIDADE`,
    `LIMITE_ESTENDIDO_EXTRA_MIN`, `COOLDOWN_POPUP_PROXIMIDADE_MS`,
    `detalharComposicaoDeslocamento` e `getDiaRelativo`, que só essa função
    usava.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| AP-01 | `buscarSugestaoProximidade` aparece uma vez em `useSugestaoProximidade.ts`, com o texto original, e não continua na janela. Fora isso, a janela só muda no import do hook, nos imports removidos e na chamada. |
| AP-02 | `tsc --noEmit` e `eslint --max-warnings=0` passam, sem nome novo sem uso e sem caminho absoluto de máquina. |
| AP-03 | A suíte Vitest passa inteira, sem teste alterado. |
| AP-04 | `next build` conclui e gera `/agenda`. |
| AP-05 | Com a API do Stage em modo só leitura, a janela aparece igual na versão anterior e nesta, e a sugestão por proximidade se comporta igual nas duas. Casos conferidos: sugestão dentro do limite e aceita, com a data e o horário aplicados; sugestão acima do limite e recusada; e resposta sem sugestão. Os pedidos enviados também são os mesmos. |
