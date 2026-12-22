# Laudo domiciliar e WhatsApp ao tutor

## Requisitos

- RF-001: persistir `origem_atendimento` opcional em `laudos` (`clinica_parceira` ou `domiciliar`). A migração adiciona a coluna e preenche `domiciliar` nos laudos já ligados a agendamento domiciliar.
- RF-002: um laudo é domiciliar quando `laudos.origem_atendimento == "domiciliar"` ou quando o agendamento vinculado tem `origem_atendimento == "domiciliar"`. A listagem e o detalhe expõem `atendimento_domiciliar` e `origem_atendimento`.
- RF-003: no upload de PDF de eletrocardiograma, se o laudo for domiciliar (agendamento domiciliar ou campo explícito `origem_atendimento=domiciliar`), permitir salvar sem `clinic_id` e sem `veterinario_parceiro_id`. Upload de clínica parceira continua exigindo clínica ou veterinário parceiro.
- RF-004: o formulário de upload oferece a opção “Atendimento domiciliar (enviar direto ao tutor)”. Com agendamento domiciliar, a opção fica marcada. Sem essa marcação e sem parceiro, o salvamento continua bloqueado.
- RF-005: `POST /laudos/{id}/whatsapp-tutor` envia o PDF ao WhatsApp do tutor do paciente quando o laudo estiver finalizado e for domiciliar, com ou sem agendamento. Com agendamento, o tutor do agendamento deve coincidir com o tutor do paciente. Sem WhatsApp cadastrado, recusar.
- RF-006: o botão “Enviar PDF ao tutor” aparece na lista e no detalhe do laudo domiciliar finalizado (ou já liberado no portal).
- RF-007: criação dos demais tipos de laudo aceita `origem_atendimento` e herda `domiciliar` do agendamento vinculado, para o mesmo envio ao tutor.
- RF-008: liberação no portal, aviso WhatsApp de portal e geração de OS com pagador parceiro continuam exigindo clínica ou veterinário parceiro, inclusive em laudo domiciliar.

## Aceitação

| ID | Critério |
| --- | --- |
| CA-001 | Upload de ECG domiciliar, agendado ou avulso, salva sem clínica e sem veterinário parceiro e grava `origem_atendimento=domiciliar`. |
| CA-002 | Upload de ECG de clínica parceira sem clínica e sem veterinário parceiro continua recusado. |
| CA-003 | `whatsapp-tutor` envia para laudo domiciliar com agendamento e para laudo domiciliar avulso; recusa laudo de clínica e tutor divergente do agendamento. |
| CA-004 | Lista e detalhe mostram o botão de envio ao tutor só para laudo domiciliar finalizado; o detalhe dispara o mesmo endpoint. |
| CA-005 | Portal, WhatsApp de portal e OS com pagador parceiro seguem exigindo parceiro. |
| CA-006 | Laudo de outro tipo ligado a agendamento domiciliar, ou criado com `origem_atendimento=domiciliar`, fica elegível ao envio ao tutor. |

## Contratos

- Coluna: `laudos.origem_atendimento VARCHAR(32) NULL`.
- Upload: campo de formulário opcional `origem_atendimento`.
- `GET /laudos` e `GET /laudos/{id}`: `origem_atendimento`, `atendimento_domiciliar`.
- `POST /laudos/{id}/whatsapp-tutor`: mesmo corpo e mesma resposta atuais.
