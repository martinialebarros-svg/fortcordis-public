# Intenção

Etapa 1 da divisão de `backend/app/services/assistente_ia_tools.py`, um dos
maiores arquivos do backend, com 3.995 linhas.

Esta etapa tira o **catálogo das ferramentas do assistente de IA** e o leva
para o módulo novo `backend/app/services/assistente_ia_catalogo.py`. O
catálogo tem três partes:

- `TOOL_DEFINITIONS`: as definições que o modelo recebe, com nome, descrição
  e parâmetros de cada ferramenta.
- `tool_result_summary`: o resumo curto de cada resultado, para o histórico.
- `tool_result_for_model`: a versão do resultado que volta ao modelo.

## Por que este grupo

- São 584 linhas, quase 15% do arquivo.
- Os três nomes só dependem de `typing.Any` e não usam nenhum outro nome do
  arquivo.
- Nenhum outro nome do arquivo os usa. Quem os usa são
  `assistente_ia_service.py` e `assistente_ia_autonomy.py`, que importam de
  `assistente_ia_tools`.
- Nenhum teste os substitui (`patch` ou `monkeypatch`).

## Fora do escopo

- Qualquer mudança de comportamento, de texto das definições ou de rota da API.
- As ferramentas em si (`analisar_faturamento`, `solicitar_*`, `_approve_*`,
  `execute_tool` etc.), que ficam para as próximas etapas.

## Risco

Baixo:

- O texto é movido literalmente.
- `assistente_ia_tools.py` reimporta os três nomes, então quem importa de lá
  continua recebendo os mesmos objetos.
