# Intenção

Esta é a etapa 2 da divisão de `backend/app/api/v1/endpoints/laudos.py`, que
depois da etapa 1 tem 4.844 linhas. A etapa tira desse arquivo as 13 funções e
constantes do **estado de liberação no portal de parceiros**:
- quais veterinários parceiros recebem o laudo, por indicação direta ou por
  vínculo com a clínica;
- quais já foram liberados;
- os downloads registrados;
- a montagem do estado que a tela mostra;
- a gravação do alvo de liberação e a mensagem de sucesso.

Elas vão para o módulo novo `backend/app/services/laudo_portal_liberacao.py`.

## Por que este grupo

- Cada função só depende de outras do mesmo grupo, de modelos e de
  `app.core.portal_release`. Nenhuma depende de outra parte de `laudos.py`.
- Nenhuma delas chama, por dentro, uma função que os testes substituem
  (`patch`/`monkeypatch`) em `laudos`. Assim, mover não muda o que os testes
  substituem.

## Fora do escopo

- Qualquer mudança de comportamento, de texto ou de rota da API.
- O erro 500 que já existe em `GET /laudos/{id}/portal/equipe` quando o laudo
  não tem exame. Ele fica registrado como tarefa à parte.
- As rotas de liberação, revogação e aviso, que continuam em `laudos.py`.

## Risco

Baixo:
- O texto de cada função é movido literalmente.
- `laudos.py` reimporta os 13 nomes. Assim continuam funcionando:
  - `from app.api.v1.endpoints.laudos import <nome>`;
  - os `patch`/`monkeypatch` que os testes fazem em
    `_serialize_portal_release_state` e `_veterinarios_destinatarios_do_laudo`.

  Essas duas funções só são chamadas a partir de `laudos.py`, que as procura
  no próprio módulo, onde a substituição continua valendo.
