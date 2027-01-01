# Intenção

Etapa 2 da divisão de `backend/app/services/assistente_ia_tools.py`. Depois
da etapa 1, o arquivo tem 3.412 linhas.

A etapa tira de lá dois grupos e cria um módulo novo para cada um:

- **`app/services/assistente_ia_tool_base.py`**, a base comum das
  ferramentas. São 13 nomes:
  - o fuso local e os status de agendamento ativos;
  - o contexto que cada ferramenta recebe (`AssistenteIAToolContext`);
  - a leitura e a escrita de JSON;
  - a normalização de texto e a busca de registros por nome aproximado;
  - a leitura de datas e horas.
- **`app/services/assistente_ia_analises.py`**, as ferramentas de análise
  que só leem dados. São 6 nomes:
  - `analisar_faturamento`;
  - `analisar_servicos_realizados`;
  - `projetar_faturamento_agenda`;
  - `relatorio_debitos_pendentes`;
  - os 2 auxiliares exclusivos delas.

## Por que estes grupos

- As 4 análises só leem dados e não mudam nada no sistema.
- Para separá-las, é preciso levar junto as funções auxiliares que elas usam.
  Como o resto do arquivo também usa essas funções, elas formam uma base
  comum, em módulo próprio.
- Nenhum dos 19 nomes é substituído pelos testes (`patch` ou `monkeypatch`).
- Nenhum deles chama um nome que os testes substituem: `registrar_auditoria`,
  `_validate_appointment_candidate` e `execute_tool`.

## Fora do escopo

- Qualquer mudança de comportamento, de texto ou de rota da API.
- As ferramentas que pedem confirmação (`solicitar_*`), as aprovações
  (`_approve_*`), `decide_pending_action` e `execute_tool`.

## Risco

Baixo. O texto é movido literalmente, e `assistente_ia_tools.py` reimporta os
19 nomes. Quem importa de lá continua recebendo os mesmos objetos, inclusive
`whatsapp_bot_tools.py`, `assistente_ia_service.py` e os testes.
