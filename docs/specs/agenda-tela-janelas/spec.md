# Especificação

## Estrutura resultante

Cinco componentes novos em `frontend/app/agenda/componentes/`. Cada um tem o
texto original do bloco e recebe por props os estados e as funções que usa:

- `ModalConfirmarExclusao.tsx`: confirmação de exclusão (3 props);
- `ModalReabilitarReserva.tsx`: reabilitação de reserva expirada (7 props);
- `ModalTipoHorario.tsx`: horário comercial ou plantão (6 props);
- `ModalReceberPagamento.tsx`: recebimento do pagamento (36 props);
- `ModalOSGerada.tsx`: aviso de ordem de serviço gerada (2 props).

`frontend/app/agenda/page.tsx` troca cada bloco pelo componente, no mesmo
lugar, e deixa de importar o que só as janelas usavam. O resto não muda.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| AJ-01 | O texto de cada janela nos componentes novos é igual ao bloco original, fora o recuo. O resto de `page.tsx` fica igual, fora os blocos trocados pelos componentes e os imports. |
| AJ-02 | `tsc --noEmit` passa, e `eslint --max-warnings=0` passa em `page.tsx` e nos componentes novos. |
| AJ-03 | A suíte completa do `vitest` do frontend dá o mesmo resultado na `stage` e com a mudança. O `next build` de produção passa. Nenhum teste é alterado. |
| AJ-04 | Comparação das duas versões: um build local da `stage` e um da mudança, com os dados do Stage e só com leituras. Nas duas, a Agenda mostra o mesmo texto nas visões do roteiro da etapa 1. Também mostra as mesmas janelas de exclusão, de tipo de horário, de recebimento e de reabilitação de reserva, abertas pelo botão de cada uma. |
| AJ-05 | O deploy no Stage termina com sucesso, com canário aprovado. O build da `stage` já com o merge, percorrido do mesmo jeito que em AJ-04, mostra o mesmo texto que o build de antes do merge. |
