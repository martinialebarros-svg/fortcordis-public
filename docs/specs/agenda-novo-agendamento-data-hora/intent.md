# Intenção

Esta é a etapa 3 da divisão de `frontend/app/agenda/NovoAgendamentoModal.tsx`,
que tinha 4.101 linhas depois da etapa 2. A parte de data e hora da janela
de novo agendamento é separada em componentes, no mesmo modelo das etapas
anteriores:

- os campos de data e hora;
- o título e o botão do assistente de horários;
- o aviso de bloqueio do horário manual;
- o painel do assistente, com as etapas, as ofertas sugeridas e o crédito do cliente;
- a reserva provisória, com o destinatário da mensagem no WhatsApp;
- o campo de observações.

A janela continua sendo a dona do estado e das funções.

## Fora do escopo

- Qualquer mudança de comportamento, texto, layout ou chamada à API.
- Os estados, as funções e as regras do assistente, que continuam onde estão.

## Risco

Baixo. O texto de cada bloco é movido literalmente, só com a indentação
ajustada. Na janela, cada bloco dá lugar ao componente, que recebe as mesmas
variáveis.
