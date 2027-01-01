# Especificação

`openPage`, em `frontend/app/laudos/echo-clinical-copilot-page.test.tsx`, só
devolve o controle depois que, além das esperas que já tinha:

1. o botão "Salvar rascunho" está habilitado. Ele só habilita quando
   `editorDraft.blocked` é falso, que é a mesma condição que faz o editor
   aceitar o `onApply` do copiloto;
2. no modo `editar`, `copilot().snapshot.current_fields.conclusao` é
   "Conclusão salva.", o valor que vem da carga do laudo.

Nenhum outro arquivo de código muda, nenhum caso de teste muda e nenhum
timeout é alterado.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| CA-01 | Com o código anterior, atrasar a resposta mockada de `GET /laudos/editor-drafts/...` reproduz o erro do CI nos três casos de edição. |
| CA-02 | Com a mudança, os 4 casos do arquivo passam com a resposta do rascunho atrasada em 150 ms e em 600 ms, e com a de `GET /laudos/906` atrasada em 400 ms. |
| CA-03 | `npx vitest run` em `frontend/` passa em várias rodadas seguidas, também com a CPU sob carga. |
| CA-04 | O diff fora de `docs/specs/` se limita a `openPage` no arquivo de teste. |
