# Intenção

`frontend/app/atendimento/page.tsx` é o maior arquivo do sistema: 8.990 linhas,
cerca de 368 KB. As seções visuais já foram separadas em 47 componentes
(`app/atendimento/components/`), mas o arquivo ainda reúne, num só lugar, 50
tipos, as constantes da tela, cerca de 50 funções auxiliares sem estado e o
componente da página, com todo o estado e os handlers.

Cada correção no atendimento clínico passa por esse arquivo. O objetivo desta
primeira etapa é tirar dele o que não depende do estado da página, **sem
alterar nenhum comportamento visível ou chamada à API**.

## Fora do escopo

- Estado, efeitos e handlers do componente da página. Ficam para as próximas
  etapas, agrupados por assunto em hooks.
- O JSX da página.
- `app/agenda/NovoAgendamentoModal.tsx` e os endpoints do backend.

## Risco

Baixo. As declarações são movidas por script, sem redigitação. O TypeScript
confere cada uso, e a página continua reexportando os três tipos que
`lib/atendimento-form-merge.ts` e `lib/atendimento-draft-recovery.ts` importam
dela.
