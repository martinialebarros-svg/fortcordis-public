# Detalhe do laudo e agendamento_id

## Requisitos

- RF-001: `GET /laudos/{id}` (`obter_laudo`) inclui `agendamento_id` com o valor persistido no laudo, ou `null` quando o laudo não tem agendamento.
- RF-002: se o objeto do laudo não define `agendamento_id`, a serialização trata o campo como `null` e não levanta `AttributeError`. Os campos `origem_atendimento` e `atendimento_domiciliar` continuam no detalhe.
- RF-003: o teste `test_historical_age_matches_exam_for_all_report_types_and_pdf_paths` cobre o caminho `saved_report` com fake de laudo e confirma a idade histórica.
- RF-004: laudo domiciliar sem clínica e sem veterinário parceiro, e o envio do PDF ao tutor, permanecem como no PR #159.

## Aceitação

| ID | Critério |
| --- | --- |
| CA-001 | `obter_laudo` devolve `agendamento_id` do laudo real e `null` quando ausente. |
| CA-002 | Fake sem o atributo `agendamento_id` não quebra `obter_laudo`. |
| CA-003 | Os 20 subtestes de idade histórica no caminho `saved_report` passam. |
| CA-004 | Testes de upload domiciliar e WhatsApp ao tutor do PR #159 continuam passando. |

## Contratos

- `GET /laudos/{id}`: `agendamento_id` (`int | null`), `origem_atendimento`, `atendimento_domiciliar`.
