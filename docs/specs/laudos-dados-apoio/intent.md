# Intenção

Esta é a etapa 3 da divisão de `backend/app/api/v1/endpoints/laudos.py`, que
depois da etapa 2 tem 4.457 linhas. A etapa tira desse arquivo os 24 nomes
(funções e constantes) dos **dados de apoio do laudo**:
- localizar ou criar o paciente;
- a origem do atendimento (clínica ou domiciliar) e o agendamento ligado ao
  laudo;
- os anexos guardados no laudo, inclusive o PDF externo do eletrocardiograma;
- a leitura de datas e filtros.

Eles vão para o módulo novo `backend/app/services/laudo_dados_apoio.py`.

## Por que este grupo

- Cada nome só depende de outros do mesmo grupo, de `app/utils` e de
  `_to_optional_int`, que já está em `laudo_portal_liberacao.py`. Nenhum
  depende de outra parte de `laudos.py`.
- Nenhum deles chama, por dentro, uma função que os testes substituem
  (`patch`/`monkeypatch`) em `laudos`.

## Fora do escopo

Qualquer mudança de comportamento, de texto ou de rota da API.

## Risco

Baixo:
- O texto de cada função é movido literalmente.
- `laudos.py` reimporta os 24 nomes. Assim continuam funcionando:
  - `from app.api.v1.endpoints.laudos import <nome>`;
  - `laudos_endpoint._parse_data_exame` em `laudo_pdf_service.py`;
  - os `patch` dos testes em `_resolver_ou_criar_paciente` e
    `_extrair_pdf_externo_laudo`.

  Essas duas funções só são chamadas a partir de `laudos.py`, que as procura
  no próprio módulo, onde a substituição continua valendo.
- `_ANEXOS_UNSET` é um objeto sentinela comparado com `is`. A reexportação
  mantém o mesmo objeto.
