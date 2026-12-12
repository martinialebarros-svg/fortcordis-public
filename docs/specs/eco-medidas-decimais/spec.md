# Especificação — casas decimais nas medidas do eco

Função pura `stepEchoMeasurement(value, direction)` em
`frontend/lib/echo-measure-step.ts`, usada pelo `MedidaInput` dos dois editores.

- CA-001. Com `12,34`, **+** resulta `12,35` e **−** resulta `12,33`. Com
  `12.34`, os resultados são `12.35` e `12.33`. O separador digitado é mantido.
- CA-002. O cálculo usa aritmética inteira: `0,29` + → `0,30`; `9,99` + →
  `10,00`; sem resíduos de ponto flutuante.
- CA-003. Valores com mais de duas casas mantêm a precisão (`12,345` + →
  `12,355`). Valores com menos casas são completados (`12` + → `12,01`).
- CA-004. O resultado nunca fica negativo: se o ajuste levaria abaixo de zero,
  o valor permanece igual.
- CA-005. Campo vazio: **−** não altera; **+** resulta `0,01`.
- CA-006. Texto que não é um decimal simples não negativo (`abc`, `12,3,4`,
  `-1`, `1e3`, `12 mm`) não é sobrescrito pelos botões.
- CA-007. Campo somente leitura continua sem alteração pelos botões.
- CA-008. A medida ajustada aparece igual na tela, na prévia e no PDF, na
  criação e na edição do laudo.
