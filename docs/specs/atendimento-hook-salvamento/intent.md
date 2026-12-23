# Intenção

Décima terceira e última etapa da divisão de
`frontend/app/atendimento/page.tsx`. A etapa 12 separou o catálogo e os
painéis de exames. Esta separa o **salvamento do atendimento**: montar o
payload a partir do formulário, criar o atendimento quando ainda não existe,
enviar a gravação, mesclar a resposta no formulário, atualizar o estado do
autosave e o backup local, e a fila que impede dois salvamentos simultâneos.

## Por que agora

É o último bloco grande e contínuo da página (cerca de 230 linhas). Ficou por
último por ser o mais sensível: é ele que garante que nada digitado se perca e
que a resposta de um registro não caia em outro.

## Fora do escopo

- Qualquer mudança de comportamento, texto, layout ou chamada à API.
- O estado do autosave, o temporizador, os efeitos que disparam o autosave e
  o backup local (`gravarBackupLocalAtendimento`, `limparBackupConfirmado`,
  `clearDraftStorage`) continuam na página. Mover efeitos mudaria a ordem em
  que o React os executa.
- Abrir, criar e finalizar atendimento.

## Risco

Médio. O código é movido literalmente, mas é o caminho de gravação do
prontuário. Dois pontos exigem atenção:

- `setReceitas` e `setAdendos` vêm de hooks chamados depois deste, porque
  esses hooks dependem de `saveAtendimento`. Entram no hook embrulhados em
  funções, que só os leem quando um salvamento termina, como a página fazia.
- O teste de corridas de contexto (`atendimento-context-races.test.ts`)
  executa as funções reais lendo o código-fonte. Ele passa a procurar também
  no arquivo novo, sem mudar nenhuma verificação.
