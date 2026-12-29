# Intenção

Esta é a etapa 1 da divisão de `backend/app/api/v1/endpoints/laudos.py`, que
tem 5.213 linhas. A etapa tira desse arquivo as 20 funções e constantes do
**conteúdo clínico** do laudo. Elas normalizam, extraem e montam os dados de:
- pressão arterial;
- ultrassonografia abdominal;
- ecocardiograma: cabeçalho, descrição e laudo estruturado.

Elas vão para o módulo novo `backend/app/services/laudo_conteudo_clinico.py`.

## Por que este grupo primeiro

- São funções puras: não usam banco de dados, sessão nem usuário.
- Cada uma só depende de outras do mesmo grupo ou de utilitários de
  `app/utils`.
- Nenhuma delas chama, por dentro, uma função que os testes substituem
  (`patch`/`monkeypatch`) em `laudos`. Assim, mover não muda o que os testes
  substituem.

## Fora do escopo

- Qualquer mudança de comportamento, de texto ou de rota da API.
- As demais partes do arquivo: portal, WhatsApp, PDF, criação e edição de
  laudos e exames. Ficam para etapas seguintes.

## Risco

Baixo:
- O texto de cada função é movido literalmente.
- `laudos.py` reimporta os 20 nomes. Assim continuam funcionando:
  - `from app.api.v1.endpoints.laudos import <nome>`;
  - `laudos_endpoint.<nome>` em `laudo_pdf_service.py`;
  - os `patch("app.api.v1.endpoints.laudos.<nome>")` dos testes.

  Os testes substituem dois nomes do grupo:
  `_extrair_pressao_arterial_de_anexos` e
  `_extrair_ecocardiograma_cabecalho_de_anexos`. Eles só são chamados a partir
  de `laudos.py` e de `laudo_pdf_service.py`, que os procuram no módulo
  `laudos`, onde a substituição continua valendo.
- O módulo novo só importa de `app/utils`, então não cria importação circular.
