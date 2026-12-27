# Intenção

Esta é a etapa 4 da divisão de `frontend/app/agenda/NovoAgendamentoModal.tsx`,
que tinha 3.644 linhas depois da etapa 3. Agora sai da janela parte da lógica,
e não só da tela:

- 13 funções de data, horário e mensagens de erro da API, que não dependem do
  estado da janela, vão para `novo-agendamento/utilitarios.ts`, junto com a
  comparação de nomes de raça;
- o catálogo de raças do cadastro rápido do animal (estado, raças próprias e
  ajustes salvos no navegador, e cadastrar, editar e excluir raça) vira o hook
  `novo-agendamento/useRacasAnimal.ts`.

## Fora do escopo

- Qualquer mudança de comportamento, texto, layout ou chamada à API.
- As outras partes da lógica da janela (assistente, reserva, tutor, WhatsApp),
  que continuam onde estão.

## Risco

Baixo. O texto de cada função e de cada parte do hook é movido literalmente.
O hook é chamado no mesmo lugar em que ficavam os estados de raça, e os três
efeitos de raça continuam sendo os primeiros efeitos da janela. Por isso a
ordem dos hooks e dos efeitos do React não muda.
