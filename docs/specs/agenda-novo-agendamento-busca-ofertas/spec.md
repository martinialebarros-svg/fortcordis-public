# Especificação

## Estrutura resultante

- **`useBuscarSugestoesHorario(entrada)`**
  - Recebe um objeto com os 25 nomes da janela que a função usa: os estados e
    setters do assistente, `agendamento`, `clinicas`, `formData`,
    `sequenciaConsultaOfertasRef`, `preferenciaResolvida`,
    `intervaloSugestaoMinutos`, `hojeLocalIso`,
    `tutorSelecionadoGeorreferenciado` e `obterDuracaoServicoSelecionado`.
  - Devolve `buscarSugestoesHorario`.
- **Na janela**
  - A função é obtida no mesmo lugar onde estava.
  - A janela deixa de importar o tipo `AssistenteOfertaResponse`, que só essa
    função usava.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| AB-01 | `buscarSugestoesHorario` aparece uma vez em `useBuscarSugestoesHorario.ts`, com o texto original, e não continua na janela. Fora isso, a janela só muda no import do hook, no import do tipo removido e na chamada. |
| AB-02 | `tsc --noEmit` e `eslint --max-warnings=0` passam, sem nome novo sem uso e sem caminho absoluto de máquina. |
| AB-03 | A suíte Vitest passa inteira, sem teste alterado. |
| AB-04 | `next build` conclui e gera `/agenda`. |
| AB-05 | Com a API do Stage em modo só leitura, a janela aparece igual na versão anterior e nesta. A geração de ofertas se comporta igual nas duas: com o aviso de dados incompletos, com duas ofertas e sem ofertas num dia passado. O pedido de ofertas enviado também é o mesmo. |
