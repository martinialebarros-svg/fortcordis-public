# Verificação

Base: `stage` em `bf611d3`.

| Critério | Status | Evidência |
| --- | --- | --- |
| CA-01 | aprovado localmente | Cópia temporária do teste, com o código anterior e a resposta de `GET /laudos/editor-drafts/...` atrasada em 150 ms: os três casos de edição falham com `expected 'Conclusão salva.' to be 'Conclusão revisada.'`, o mesmo erro do CI. O caso do laudo novo passa. |
| CA-02 | aprovado localmente | Com a mudança, a mesma cópia passa nos 4 casos com o rascunho atrasado em 150 ms e em 600 ms, e com `GET /laudos/906` atrasado em 400 ms. A cópia foi apagada e não entra no diff. |
| CA-03 | aprovado localmente | `npx vitest run` em `frontend/`: 5 rodadas seguidas com 3.299 testes aprovados em 193 arquivos. Com 4 processos ocupando os 4 núcleos da máquina, 2 rodadas da suíte inteira e 10 rodadas do arquivo também passaram. |
| CA-04 | aprovado localmente | `git diff --stat` fora de `docs/specs/` mostra só `frontend/app/laudos/echo-clinical-copilot-page.test.tsx`, e só `openPage` mudou nele. |

## Achados para o usuário real (não corrigidos aqui)

- **A carga não sobrescreve a edição de um usuário.** `carregarLaudo` preenche
  todos os campos num único lote, antes que o usuário consiga interagir. O
  copiloto fica dentro do `<fieldset>` da edição, que fica desabilitado
  enquanto o rascunho está em `loading`, `recovery` ou `closed`. Por isso o
  usuário não consegue clicar em aplicar durante a consulta do rascunho, que é
  a janela em que o teste caía. Isso foi conferido no código, não na tela.
- **Observação para avaliar à parte:** quando o rascunho fica em `error` ou
  `conflict`, `editorDraft.blocked` continua verdadeiro, mas o `<fieldset>` não
  fica desabilitado. Nesse estado, aplicar uma sugestão do copiloto é
  descartado sem mensagem (`handleClinicalCopilotApply` só retorna). Isso não
  foi reproduzido na tela.
