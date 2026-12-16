# Confirmacao da etapa fiscal nao passa para a etapa seguinte

## Problema

No andamento fiscal por OS (`frontend/app/fiscal/components/FiscalAndamentos.tsx`),
cada etapa exige marcar "Confirmo que..." antes de registrar. Depois de registrar
uma etapa, o formulario so era limpo num `useEffect`, que roda apos a tela ser
atualizada. Por isso havia uma atualizacao em que a etapa seguinte ja aparecia
com a confirmacao da etapa anterior ainda marcada, e com o botao habilitado.

Efeitos observados:

- o teste `RotinaFiscalPage.test.tsx` > "registrar nota exige referencia..."
  falhava de forma intermitente no CI (por exemplo no PR #104, que so alterava
  documentacao), ao conferir que o botao da etapa seguinte nasce desabilitado;
- em tese, um clique nesse instante registraria a etapa seguinte usando a
  confirmacao dada para a anterior.

## Resultado desejado

Ao mudar de etapa, o formulario (referencia, observacao, confirmacao, erro e
conflito) ja aparece limpo na mesma atualizacao, sem nenhum instante com o botao
da etapa seguinte habilitado.

## Fora do escopo

- regras de etapas, textos, contrato da API e backend;
- comportamento de falha e repeticao (a confirmacao continua mantida para tentar
  de novo quando o registro falha).
