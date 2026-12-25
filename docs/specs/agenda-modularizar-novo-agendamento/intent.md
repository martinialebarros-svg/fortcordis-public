# Intenção

`frontend/app/agenda/NovoAgendamentoModal.tsx` é hoje o maior arquivo do
frontend (5.665 linhas). Qualquer mudança na janela de novo agendamento exige
navegar por tipos, constantes e funções auxiliares misturados ao componente.

Esta é a etapa 1 da divisão, no mesmo modelo usado no Financeiro e no
Atendimento: tirar do arquivo tudo o que fica antes do componente (tipos,
constantes, funções auxiliares sem estado e a caixa de seleção com busca) e
deixar no arquivo só a janela.

## Fora do escopo

- Qualquer mudança de comportamento, texto, layout ou chamada à API.
- O corpo do componente `NovoAgendamentoModal`, que fica para as próximas
  etapas.

## Risco

Baixo. O código é movido literalmente; o corpo do componente fica idêntico. Os
sete arquivos de teste que renderizam a janela continuam importando-a do mesmo
lugar.
