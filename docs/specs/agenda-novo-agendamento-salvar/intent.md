# Intenção

Esta é a etapa 11 da divisão de `frontend/app/agenda/NovoAgendamentoModal.tsx`,
que tinha 2.232 linhas depois da etapa 10. Ela tira da janela `handleSubmit`,
a função que salva o agendamento. Com 406 linhas, é a maior que restava.

Ao salvar, a função:
- confere a divergência do pedido do WhatsApp, a data e a hora, o horário de
  funcionamento da agenda e o paciente, o tutor e a clínica;
- monta as observações do assistente e o pedido;
- envia o pedido à API. Quando a API responde, pede as confirmações de agenda
  fechada, conflito de deslocamento, sobreposição e reserva expirada e tenta
  de novo;
- mostra a tela da mensagem de WhatsApp ou fecha e limpa a janela;
- em caso de erro, mostra a mensagem.

Ela vai para o hook `novo-agendamento/useSalvarAgendamento.ts`.

## Fora do escopo

- Qualquer mudança de comportamento, texto, layout ou chamada à API.
- Dividir o interior da função. Esta etapa só a move, com o texto literal. A
  divisão interna, se valer a pena, fica para uma etapa seguinte, que pode
  então ser revisada sozinha.

## Risco

Baixo:
- O texto da função é movido literalmente, e o hook não tem estado nem efeito.
- Todos os 58 nomes que a função usa já estão declarados antes dela. Por isso o
  hook é chamado exatamente onde a função estava, e a ordem dos hooks não muda.
- É o caminho que grava o agendamento. Por isso a conferência na tela simula as
  respostas da API ao salvar, para criação e edição, com sucesso e com erro.
