# Intenção — prévia do eco explica o que falta

## Problema

Ao clicar em **Conferir e ver PDF** sem o nome do paciente, o editor de laudo
novo exibe "Não foi possível gerar a prévia. Seu rascunho continua preservado.
Tente novamente." O editor sabe o motivo (`requestPdfPreview` lança "Preencha o
nome do paciente antes de gerar a prévia."), mas `useEchoPdfPreview` troca toda
falha pela mensagem genérica. O usuário tenta de novo e não sai do lugar.

O mesmo vale para as outras pendências que o próprio usuário resolve:
recuperação de rascunho pendente e imagens não enviadas, no editor novo e no de
edição. Observado no Stage em 12/12/2026, durante a verificação de
`eco-medidas-decimais`. Relaciona-se aos achados I05/U05 do relatório de
melhorias.

## Objetivo

Para pendências resolvíveis pelo usuário, a prévia mostra o motivo e o que
fazer. Falhas de servidor, rede ou PDF inválido continuam com a mensagem
genérica, sem detalhes internos.

## Não objetivos

- Não muda as regras de quando a prévia pode ser gerada, a emissão nem o PDF.
- Não traduz nem detalha erros vindos da API.

## Risco

Baixo, só no frontend. Rollback: reverter o PR.
