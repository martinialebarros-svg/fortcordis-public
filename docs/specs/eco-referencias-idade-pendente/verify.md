# Verificação

Implementação local em 12/12/2026, branch `codex/echo-reference-age-feedback`, baseada em `origin/stage` (`b86fedc`). Capturas fornecidas pelo usuário são a evidência do preenchimento; nenhum registro real foi editado.

| Critério | Status | Evidência |
| --- | --- | --- |
| CA-001 | aprovado local | `ReferenciaComparison.age.test.tsx`: nascimento `10`, descrição acessível e idade a confirmar; nenhuma faixa Cornell liberada |
| CA-002 | aprovado local | Teste do callback sem peso/catálogo; inspeção dos três retornos (carregamento, vazio e comparação); criação e edição conectadas por `setAba("paciente")` |
| CA-003 | aprovado local | Formulário e comparação reais: `10 anos` ativa fonte de idade estimada e faixa elegível; declaração ambígua retira faixa; nascimento alternativo e medidas preservados |
| CA-004 | aprovado local | 181 arquivos / 3.249 testes Vitest, 23 testes Node, ESLint, TypeScript, build Next e guardrail SDD aprovados |

## Comandos e limites

- `npx vitest run --maxWorkers=3`: 3.249 aprovados em 86,98 s.
- `node --test`: 23 aprovados.
- `npm run lint`, `npx tsc --noEmit` e `npm run build`: saída zero; 46 páginas geradas.
- `git diff --check`: aprovado. `evaluate_guardrail` executado com arquivos alterados e não rastreados: aprovado, feature qualificada.
- Primeiro teste focado encontrou histórico de chamadas do mock entre testes; isolamento corrigido com `vi.clearAllMocks` antes da suíte completa. Data dos novos testes fixada em 12/12/2026.
- Cenário sintético exercitado em DOM (Testing Library); não houve navegação manual autenticada nem edição do laudo exibido nas capturas. Backend/PDF não alterados; suas suítes não foram necessárias para esta mudança de orientação e navegação.

## Publicação autorizada

Em 12/12/2026 o usuário pediu “publique”. A validação local não comprova instalação em Stage/produção. Evidência operacional privada em `Documents/Codex/2026-12-12/echo-reference-age-release/`.

O preflight confirmou produção `f994665f` e Stage `b86fedc6` instalados, serviços ativos, filas sem trabalho, lock local do backup disponível e cerca de 5 GB livres. Os 15 caminhos de diferença entre Stage e produção foram inventariados: a candidata promove os nove caminhos deste ajuste sobre a árvore de produção, além de oito documentos históricos de Stage exigidos pela estrutura SDD, sem incluir o código das frentes paralelas e a restauração recompõe o snapshot integrado de Stage. Nenhum laudo real será alterado.

Candidata isolada: 180 arquivos / 3.240 testes Vitest e 23 Node aprovados; lint, TypeScript e build aprovados. Os oito documentos históricos não comprovam publicação das funcionalidades paralelas. A validação de UI do passo decimal continua pendente para a frente correspondente em Stage e é identificada como fora do escopo desta promoção.

## Preparação da restauração de Stage

Branch `codex/echo-reference-age-restore`: restaura o snapshot integrado `af1d5d3`, com atualização apenas destes artefatos `spec.md` e `verify.md` para registrar RF-006. O código é idêntico ao snapshot integrado já validado (3.249 Vitest e 23 Node). O PR de restauração será integrado somente após produção instalada e conferida; instalação, canário e preservação serão registrados na evidência operacional externa.
