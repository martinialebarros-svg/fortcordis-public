# Intenção

`frontend/app/agenda/NovoAgendamentoModal.tsx` ainda tinha 4.861 linhas
depois da etapa 1. Esta etapa 2 tira da janela seis blocos visuais, cada um
para um componente próprio em `frontend/app/agenda/novo-agendamento/`:

- as seções Tutor, Animal, Clínica e Serviço do formulário;
- as janelas de cadastro rápido do tutor e do animal.

O comportamento, o texto e o layout não mudam: o texto de cada bloco é o
mesmo, só passa a receber por props o que antes lia direto da janela.
