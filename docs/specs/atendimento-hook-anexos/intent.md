# Intenção

Décima primeira etapa da divisão de `frontend/app/atendimento/page.tsx`. A
etapa 10 separou as ações dos exames do formulário. Esta separa os **anexos**:
envio de arquivos (gerais e de resultado de exame, com progresso e
cancelamento), rascunhos de envio por exame, links, abertura e visualização
de anexos (imagem com zoom e arraste, PDF com página e zoom) e exclusão.

## Por que agora

Depois dos exames do formulário, os anexos são o bloco mais coeso que resta:
cerca de 490 linhas que dependem de poucas coisas fora delas (formulário,
mensagens, confirmação, salvar e abrir o atendimento).

## Fora do escopo

- Qualquer mudança de comportamento, texto, layout ou chamada à API.
- Os estados dos anexos (formulário de link, arquivos escolhidos, progresso,
  visualização, rascunhos por exame) e os efeitos que os limpam continuam na
  página, porque também são lidos ao abrir e trocar de atendimento.
- Painéis e exames personalizados do catálogo, liberação no portal,
  impressão da solicitação, rascunho e autosave.

## Risco

Médio. O código é movido literalmente, mas envolve envio de arquivos, que em
Stage só pode ser conferido até o ponto em que o navegador barra a gravação. O
hook recebe 29 parâmetros e é chamado antes dos hooks de exames do formulário e
de adendos, que recebem funções dele.
