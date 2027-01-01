# Intenção

Etapa 4 da divisão de `backend/app/services/assistente_ia_tools.py`. Depois
da etapa 3, o arquivo tem 2.284 linhas.

O que sobrou nele são as ações que o assistente propõe e o usuário aprova:
criar, remarcar, cancelar ou excluir um agendamento, bloquear a agenda e
outras. A etapa tira de lá as **funções de apoio** dessas ações e as leva para
um módulo novo, `app/services/assistente_ia_acoes_apoio.py`. São 20 nomes:

- horários e assinaturas: `_hhmm`, `_hhmm_minutes`,
  `_agenda_exception_signature`, `_creation_signature`;
- fotografias do estado: `_record_version`, `_appointment_snapshot`,
  `_snapshot_fingerprint`, `_appointment_creation_snapshot`,
  `_references_snapshot`;
- dados do agendamento: `_contact_numbers`, `_resolve_patient_record`,
  `_build_appointment_candidate`, `_load_creation_records`,
  `_stored_datetime`;
- ação pendente: `serialize_pending_action`, `_invalidate_pending_action`,
  `_current_appointment_or_invalidate`;
- mensagem manual: `_format_message_date`, `_format_message_datetime`,
  `_build_manual_appointment_message`.

## Por que este grupo

- Nenhum dos 20 nomes é substituído pelos testes.
- Nenhum deles chama, direta ou indiretamente, um nome que os testes
  substituem no módulo: `registrar_auditoria`,
  `_validate_appointment_candidate`, `execute_tool`,
  `obter_ou_criar_deslocamento` e `serialize_deslocamento`.
- Cada um é uma peça pequena, usada pelas ferramentas `solicitar_*` e pelas
  aprovações `_approve_*`.

## Fora do escopo

- As ferramentas `solicitar_*`, as aprovações `_approve_*`,
  `decide_pending_action` e `execute_tool`. Elas chamam nomes que os testes
  substituem, e por isso ficam em `assistente_ia_tools.py`.
- `_prepare_pending_action`, `_mark_action_executed` e
  `_validate_appointment_candidate`. As duas primeiras usam
  `registrar_auditoria`, e a terceira é substituída pelos testes.
- Qualquer mudança de comportamento, de texto ou de rota da API.

## Risco

Baixo. O texto é movido literalmente, e `assistente_ia_tools.py` reimporta os
20 nomes. Quem importa de lá continua recebendo os mesmos objetos.
