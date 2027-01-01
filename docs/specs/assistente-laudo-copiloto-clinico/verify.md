# Verify — Copiloto clínico do laudo

Data: 2026-12-23. Validação local, com provedor de IA simulado e dados sintéticos.

| Critério | Status | Evidência |
|---|---|---|
| CA-001 | aprovado | `test_ai_echo_clinical_review.py`: acesso admin, flag e validação antes do provedor |
| CA-002 | aprovado | Mesmo arquivo: unidades, vistas, séries paralelas e estruturado inativo |
| CA-003 | aprovado | Mesmo arquivo: origem inventada, fonte inexistente, espécie e tema incompatíveis |
| CA-004 | aprovado | `test_ai_echo_evidence.py` e busca opcional com falha recuperável |
| CA-005 | aprovado | `EchoClinicalCopilot.test.tsx`: aplicação individual e revisão obsoleta bloqueada |
| CA-006 | aprovado | Limite diário, intervalo, auditoria sem conteúdo clínico e erros seguros, em SQLite |
| CA-007 | aprovado | Regressão, tipos, lint e build descritos abaixo |
| CA-008 | aprovado | `test_feature_is_disabled_by_default`, rota recusada e painel oculto sem a flag |
| CA-009 | aprovado | Testes de idade/método na busca de referência, faixas não publicadas e medidas não confirmadas |
| CA-010 | aprovado | `echo-clinical-copilot-page.test.tsx`: páginas reais novo/editar, legado e divergência |
| CA-011 | aprovado | Formato tolerado, dado inventado descartado e aviso sem repetir a afirmação (backend e painel) |
| CA-012 | aprovado | Métodos e ondas no retrato; alerta fixo de HP alta negada, sem disparar em frases que não negam |

## Execuções

- Backend completo (`unittest discover`): 2.958 testes, 155 pulados, 3 falhas em
  `test_whatsapp_bot_worker_service.py`. As mesmas 3 ocorrem na `stage` de origem, sem
  esta mudança, no mesmo ambiente local; a causa não foi investigada aqui.
- Frontend: 192 arquivos e 3.294 testes Vitest, mais 23 testes Node, aprovados.
- `tsc --noEmit`, ESLint global e `next build` aprovados.

## Homologação em Stage, 2026-12-26 (antes da correção)

Sete casos fictícios com o provedor real, sem salvar laudo. Todos responderam (um só na
segunda tentativa, após erro de serviço), em 10 a 36 s, e todos tiveram ao menos uma
sugestão descartada pela validação.

- Coerentes: fenótipo hipertrófico felino e unidades ambíguas.
- Parciais: mitral (não apontou AE/Ao), exame incompleto e HP sem revisão.
- Falhas: HP revisada e ondas fundidas, ambas com zero achados.

Correção: tolerância apenas de formato na origem citada, aviso de descarte, métodos e
ondas enviados ao modelo e alerta fixo para HP alta negada no texto.

### Repetição depois da correção (prompt v3)

Os mesmos casos passaram a apontar: conclusão normal sem descrição, AE/Ao contra átrio
"preservado" e B1 contra remodelamento, HP revisada negada na conclusão (modelo e regra
fixa), HP pendente sem reclassificação e E/A usada com ondas fundidas. Os descartes restantes tinham uma só causa, a
citação da vista de aquisição vazia (`acquisition_view`), aceita desde então apenas como
"Não preenchido" e sem sustentar texto.

## Não verificado

- Conferência clínica das respostas pelo médico-veterinário.
- Painel ligado em navegador, em desktop ou celular.
- Limite de chamadas com vários workers no PostgreSQL.

Esses itens são condição para ligar `AI_ECHO_COPILOT_ENABLED` em produção; ver `plan.md`.
Desde 2026-12-25, `deploy-stage.yml` liga a flag somente em Stage, para homologá-los. O
workflow de produção não define a variável, então promover o código não ativa o copiloto.
