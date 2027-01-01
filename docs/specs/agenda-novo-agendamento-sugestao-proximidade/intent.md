# Intenção

Esta é a etapa 10 da divisão de `frontend/app/agenda/NovoAgendamentoModal.tsx`,
que tinha 2.464 linhas depois da etapa 9. Ela tira da janela a função
`buscarSugestaoProximidade`.

Na edição de um agendamento, quando a recepção troca a clínica e o serviço, a
função:
- consulta a API por um atendimento próximo;
- monta a mensagem do assistente;
- quando cabe, pergunta se a recepção quer aplicar a data sugerida;
- se a resposta for sim, busca os horários operacionais dessa data.

Ela vai para o hook `novo-agendamento/useSugestaoProximidade.ts`.

## Fora do escopo

- Qualquer mudança de comportamento, texto, layout ou chamada à API.
- O efeito que dispara a função e `handleSubmit`, que continuam na janela.

## Risco

Baixo:
- O texto da função é movido literalmente, e o hook não tem estado nem efeito.
- A função usa quatro nomes que a janela declara depois dela:
  `tutorSelecionadoOption`, `tutorSelecionadoGeorreferenciado`,
  `obterDuracaoServicoSelecionado` e `buscarSugestoesOperacionais`. Por isso o
  hook é chamado logo depois de `buscarSugestoesOperacionais`, e não onde a
  função estava.
- Ela só é usada dentro do efeito de proximidade, que não a lista como
  dependência e só roda depois de a janela terminar de montar. Nesse momento o
  nome já está definido, então a mudança de posição não altera o
  comportamento nem a ordem dos hooks.
