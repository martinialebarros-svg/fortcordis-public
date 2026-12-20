# Especificação

## Estrutura resultante

| Arquivo | Conteúdo |
| --- | --- |
| `frontend/app/atendimento/hooks/usePresetsPrescricaoAtendimento.ts` | Estados `prescriptionPresets`, `nomeNovoPresetPrescricao` e `presetPrescricaoEmEdicaoId` e as ações `salvarPresetPrescricaoAtual`, `aplicarPresetPrescricao`, `editarPresetPrescricao`, `cancelarEdicaoPresetPrescricao` e `removerPresetPrescricao`. |
| `frontend/app/atendimento/page.tsx` | Chama `usePresetsPrescricaoAtendimento({ form, setField, medicamentos, setPrescricaoValidationErrors, setErro, setSucesso, setWorkspacePainel })` e desestrutura só os nomes que ainda usa. Os efeitos de carregar e gravar os presets no navegador continuam na página, sem mudança. |

A chamada fica logo depois do estado de validação da prescrição, o último dos
parâmetros a ser declarado. Para isso, a linha de `setField` (que só depende de
`setForm`) sobe para logo depois do estado `form`, sem mudança no conteúdo. O
TypeScript recusaria qualquer uso durante a renderização antes da declaração
(TS2448), e a checagem passa.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| HP-01 | As linhas de estado e as ações no hook são cópias literais das que saíram da página, na mesma ordem. |
| HP-02 | `tsc --noEmit` e `eslint --max-warnings=0` passam. |
| HP-03 | A suíte Vitest passa inteira, sem alteração em nenhum teste. |
| HP-04 | `next build` conclui e gera `/atendimento`. |
| HP-05 | Com os dados do Stage, só leitura no servidor: na aba Prescrição, salvar sem nome, aplicar um preset com medicamento, salvar, aplicar o preset salvo, editar, cancelar, atualizar e remover produzem os mesmos textos, valores de campos, mensagens, presets gravados no navegador e capturas da versão anterior. |
| HP-06 | Em Stage, depois do merge, os presets de prescrição funcionam como antes. |
