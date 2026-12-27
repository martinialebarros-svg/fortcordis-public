# Intenção

Esta é a etapa 7 da divisão de `frontend/app/agenda/NovoAgendamentoModal.tsx`,
que tinha 2.873 linhas depois da etapa 6. Ela tira da janela as ações do
cadastro rápido de tutor e de animal:

- `abrirModalTutor` e `abrirModalAnimal`, que abrem cada janela de cadastro já
  preenchida ou limpa;
- `salvarNovoTutor` e `salvarNovoAnimal`, que validam, gravam e atualizam a
  janela com o tutor ou o animal novo.

Elas vão para o hook `novo-agendamento/useAcoesCadastroTutorAnimal.ts`.

## Fora do escopo

- Qualquer mudança de comportamento, texto, layout ou chamada à API.
- **Estados do cadastro** (janela aberta, salvando, formulário do tutor e do
  animal): continuam na janela. Eles são declarados antes dos hooks de raças e
  de endereço, que dependem deles, e mudar essa ordem mudaria a ordem dos hooks.
- **`preencherModalTutor`:** continua na janela, porque `carregarPanoramaTutor`
  também a usa.

## Risco

Baixo:
- O texto das quatro funções é movido literalmente.
- O hook não tem estado nem efeito: só recebe por parâmetro o que as funções
  usavam e devolve as quatro funções. A ordem dos hooks da janela não muda.
- A chamada do hook fica exatamente onde as funções estavam.
