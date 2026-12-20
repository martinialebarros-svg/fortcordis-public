# Especificação

## Estrutura resultante

| Arquivo | Conteúdo |
| --- | --- |
| `frontend/app/atendimento/tipos.ts` | Os 50 tipos da tela (`Triagem`, `ExameSolicitacao`, `PrescricaoItem`, `AtendimentoForm`, `HistoricoPaciente`...). |
| `frontend/app/atendimento/constantes.ts` | 17 constantes: status, opções de mucosa, hidratação, prognóstico e ECC; tipos de adendo; metadados de exames e da linha do tempo; etapas do editor de consulta; regras de anexo; chave e intervalo do rascunho local. |
| `frontend/app/atendimento/utilitarios.ts` | 49 funções e valores sem estado: formulários vazios e hidratação, normalização de paciente e tutor, presets locais, cálculo e validação de prescrição, status de exame, montagem dos payloads de atendimento e prescrição, rascunho local. |
| `frontend/app/atendimento/page.tsx` | Componente da página: estado, efeitos, handlers e JSX. |

Só o que é usado fora do próprio arquivo é exportado. `page.tsx` continua
exportando os tipos `AtendimentoForm`, `ExameSolicitacao` e `PrescricaoItem`.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| AM-01 | Cada declaração movida é cópia literal da original, com no máximo `export ` acrescentado. |
| AM-02 | `tsc --noEmit` e `eslint --max-warnings=0` passam. |
| AM-03 | A suíte Vitest passa inteira. O único teste alterado é `atendimento-pendencias.test.tsx`, que lê o código-fonte da página para achar `CONSULTA_EDITOR_ETAPAS` e passa a ler também `constantes.ts`. |
| AM-04 | `next build` conclui e gera `/atendimento`. |
| AM-05 | Em Stage, depois do merge, um atendimento existente abre com paciente, consulta, exames, prescrição e documentos como antes, sem erro de JavaScript. |
