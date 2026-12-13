# Verificação — prévia do eco explica o que falta

| Critério | Status | Evidência |
| --- | --- | --- |
| CA-001 | aprovado localmente | `useEchoPdfPreview.test.tsx`: "pendência resolvível pelo usuário mostra o motivo…". |
| CA-002 | aprovado localmente | Os testes existentes de falha genérica ("private provider detail" não aparece), não-PDF e timeout continuam passando. |
| CA-003 | aprovado localmente | `echo-draft-new-page.test.tsx`: "sem nome do paciente, a prévia explica o motivo e não chama o servidor". O teste falha no código anterior. |
| CA-004 | aprovado por revisão | Diff: cinco pré-condições trocadas para `EchoPreviewBlockedError` com os textos fixos. |
| CA-005 | aprovado localmente | O teste do hook gera a prévia na segunda tentativa e limpa o erro. |
| Stage | aprovado em Stage | 13/12/2026, deploy `1464fcb`: laudo novo sem paciente exibe "Preencha o nome do paciente na aba Paciente antes de gerar a prévia." e nenhuma chamada a `/preview`. |

## Verificações executadas

Base: `origin/stage` `b86fedc`.

- `vitest run --maxWorkers=4`: 180 arquivos e 3.249 testes aprovados.
- `tsc --noEmit`: aprovado.
- `eslint --max-warnings=0` nos cinco arquivos alterados: aprovado.

## Ajuste após a CI — 12/12/2026

Na CI do PR, o teste vizinho "edição invalida uma prévia pronta…" falhou duas
vezes (a segunda após nova execução), sempre logo depois do teste novo; o
histórico da CI não registra essa falha em outros PRs. Localmente não foi
reproduzido: arquivo repetido, suíte completa, Node 20 em clone limpo com
`npm ci`, um ou dois núcleos, `CI=true`, salvamento do rascunho atrasado e
esperas variadas antes de desmontar. Não há estado de módulo compartilhado no
editor nem no hook.

Mitigação: o teste novo passou para o fim do `describe` e conclui o salvamento
do rascunho antes de desmontar. A causa exata da interferência na CI segue não
identificada; se a CI passar, fica indicado que era interação entre os dois
testes, e não falha do código de produção (o caminho de sucesso da prévia não
mudou neste PR).

## Conferência em Stage

13/12/2026, deploy `1464fcb` (PRs #119 e #120): Playwright autenticado em
`/laudos/novo`, sem preencher paciente, clique em **Conferir e ver PDF**. A
mensagem específica foi exibida e o endpoint de prévia não foi chamado. A CI
do PR passou após isolar o teste novo (ver ajuste acima).
