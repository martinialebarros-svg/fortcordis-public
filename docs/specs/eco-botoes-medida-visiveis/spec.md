# Especificação — botões +/− das medidas do eco visíveis

- CA-001. O `input` do `MedidaInput` em `laudos/novo/page.tsx` e em
  `laudos/[id]/editar/page.tsx` tem `min-w-0`, podendo encolher dentro da
  linha flex, como já faz `EchoOutflowMeasurements`.
- CA-002. Em 1024, 1280, 1440 e 1920 px, todos os botões +/− da aba Medidas
  recebem o clique (nenhum encoberto por outro elemento).
- CA-003. Em celular (coluna única), o layout continua sem rolagem horizontal
  e com os botões visíveis.
- CA-004. O valor exibido e o comportamento dos botões permanecem iguais.
