# Intenção

O caso "copiloto clínico nos editores reais > na edição legada só aceita
conclusão e não toca na descrição", de
`frontend/app/laudos/echo-clinical-copilot-page.test.tsx`, falhou no CI de um
PR que só mexia em `frontend/app/agenda/` e passou num re-run:

```
AssertionError: expected 'Conclusão salva.' to be 'Conclusão revisada.'
```

O objetivo é tornar o teste estável sem mudar nenhum comportamento da
aplicação.

## Causa

A suspeita inicial era a carga do laudo sobrescrever a conclusão aplicada. Não
é isso: `carregarLaudo` preenche todos os campos no mesmo lote em que o nome
do paciente aparece, e `openPage` já espera pelo nome.

O que corre é a consulta do rascunho. Depois que o laudo carrega,
`useEchoEditorDraft` faz `GET /laudos/editor-drafts/...`. Enquanto ela não
responde, o status é `disabled` ou `loading`, `editorDraft.blocked` é
verdadeiro, e `handleClinicalCopilotApply` descarta o `onApply` em silêncio. O
`openPage` devolvia o controle antes dessa resposta. Num CI lento, o teste
aplicava a conclusão enquanto o editor ainda estava bloqueado, e a conclusão
ficava "Conclusão salva.".

## Fora do escopo

- Mudar o editor, o hook de rascunho ou o descarte do `onApply` durante a
  consulta. O achado para o usuário real fica registrado em `verify.md`.
- Aumentar timeouts, pular ou desabilitar testes.

## Risco

Baixo: só o arquivo de teste muda.
