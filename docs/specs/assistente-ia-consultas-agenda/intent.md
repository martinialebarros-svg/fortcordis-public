# Intenção

Etapa 3 da divisão de `backend/app/services/assistente_ia_tools.py`. Depois
da etapa 2, o arquivo tem 2.702 linhas.

A etapa tira de lá as ferramentas de consulta, que só leem dados, e as leva
para um módulo novo, `app/services/assistente_ia_consultas_agenda.py`. São 8
nomes:

- `localizar_agendamentos`;
- `verificar_disponibilidade`;
- `consultar_clinica_360` e `comparar_clinicas_360`;
- `consultar_funcionamento_agenda`, com os auxiliares
  `_agenda_configuration_rules` e `_agenda_day_window`;
- `listar_bloqueios_agenda`.

## Por que este grupo

- As 6 ferramentas só leem dados e não mudam nada no sistema.
- Nenhum dos 8 nomes é substituído pelos testes.
- Nenhum deles usa um nome que os testes substituem no módulo:
  `registrar_auditoria`, `_validate_appointment_candidate`, `execute_tool`,
  `obter_ou_criar_deslocamento` e `serialize_deslocamento`.
- Os testes também substituem funções dentro dos submódulos `agendamentos`,
  `conflitos`, `funcionamento` e `sugestoes`. Isso continua valendo, porque o
  código movido chama essas funções pelo mesmo objeto de módulo.

## Fora do escopo

- **`consultar_deslocamento_clinicas`** fica em `assistente_ia_tools.py`. Ela
  usa `obter_ou_criar_deslocamento` e `serialize_deslocamento`, que um teste
  substitui no módulo `assistente_ia_tools`; se ela mudasse de módulo, a
  substituição deixaria de valer.
- Qualquer mudança de comportamento, de texto ou de rota da API.
- As ferramentas que pedem confirmação (`solicitar_*`), as aprovações
  (`_approve_*`), `decide_pending_action` e `execute_tool`.

## Risco

Baixo. O texto é movido literalmente, e `assistente_ia_tools.py` reimporta os
8 nomes. Quem importa de lá continua recebendo os mesmos objetos.
