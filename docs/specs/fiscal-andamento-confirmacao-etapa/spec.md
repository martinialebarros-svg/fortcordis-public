# Especificacao

## Regras

- FC-001: quando o andamento de uma OS muda (registro concluido ou recarga da
  lista), referencia, observacao, confirmacao, erro e conflito voltam ao estado
  inicial na mesma renderizacao em que a nova etapa aparece.
- FC-002: o botao da etapa seguinte nunca fica habilitado com a confirmacao da
  etapa anterior, nem por um unico commit.
- FC-003: a chave de idempotencia da tentativa anterior e descartada quando o
  andamento muda, como antes.
- FC-004: quando o registro falha, o formulario e a confirmacao sao mantidos para
  nova tentativa com a mesma chave de idempotencia, como antes.
- FC-005: textos, etapas, chamadas a API e demais comportamentos da tela nao mudam.

## Criterios de aceitacao

- CA-001: teste que registra todas as mudancas do atributo `disabled` do botao
  durante o registro nao observa nenhuma habilitacao com o texto da etapa seguinte;
  logo apos o registro, a confirmacao da nova etapa esta desmarcada e um clique
  nao envia nada.
- CA-002: esse teste falha no codigo anterior, de forma deterministica.
- CA-003: os testes existentes da rotina fiscal continuam passando, incluindo o
  que falhava de forma intermitente.
