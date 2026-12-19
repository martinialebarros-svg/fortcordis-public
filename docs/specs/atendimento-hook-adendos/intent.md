# Intenção

Segunda etapa da divisão de `frontend/app/atendimento/page.tsx`. A primeira
(`atendimento-modularizar-pagina`, PR #136) tirou da página tipos, constantes
e funções sem estado: ela passou de 8.990 para 7.699 linhas. O que sobra é
quase todo estado (131 `useState`), efeitos (41) e funções (187) do componente,
misturados num só corpo.

Esta etapa estabelece o método para separar esse estado por assunto em hooks,
começando pelo mais isolado: os **adendos do atendimento** (continuidade pós-alta),
com 5 estados e 4 ações próprias e endpoint próprio.

## Por que adendos primeiro

O plano anterior citava começar pelo rascunho e pelo autosave. Eles são o
ponto mais delicado da página: controlam concorrência de salvamento e backup
local. Os adendos dependem de apenas 7 valores do resto da página, o que torna
o método fácil de conferir antes de aplicá-lo às áreas mais acopladas.

## Fora do escopo

- Qualquer mudança de comportamento, texto, layout ou chamada à API.
- Outras áreas da página (rascunho, exames, prescrição, documentos).

## Risco

Baixo. O código do estado e das ações é movido literalmente. A página
desestrutura do hook os mesmos nomes que usava antes, então nenhuma outra
linha dela muda.
