# Intenção

Esta é a etapa 9 da divisão de `frontend/app/agenda/NovoAgendamentoModal.tsx`,
que tinha 2.542 linhas depois da etapa 8. Ela tira da janela a função
`buscarSugestoesHorario`, chamada pelo botão "Gerar melhor oferta" do
assistente.

A função valida o tutor, a clínica e o serviço, pede as ofertas de horário à
API e grava o resultado nos estados do assistente. Ela vai para o hook
`novo-agendamento/useBuscarSugestoesHorario.ts`.

## Fora do escopo

- Qualquer mudança de comportamento, texto, layout ou chamada à API.
- As funções grandes que sobram: `buscarSugestaoProximidade` e
  `handleSubmit`.

## Risco

Baixo:
- O texto da função é movido literalmente.
- O hook não tem estado nem efeito e é chamado exatamente onde a função
  estava. Todos os nomes que ela usa já existem nesse ponto, então a ordem
  dos hooks e das declarações da janela não muda.
- A função continua lendo `sequenciaConsultaOfertasRef`, o mesmo objeto da
  janela, então o descarte de respostas atrasadas funciona igual.
