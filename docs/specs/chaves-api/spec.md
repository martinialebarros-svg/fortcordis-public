# Especificação

## Comportamento

- **CA-01 Criação.** `POST /api/v1/admin/chaves-api` (só administrador, só
  com sessão) recebe `nome`, `escopo` (`leitura` ou `escrita`) e
  `validade_dias` opcional. Padrão 90 dias para os dois escopos. Máximo 365
  dias para leitura e 180 para escrita. A resposta traz o segredo
  (`fcapi_` + 43 caracteres aleatórios) uma única vez. O banco guarda só o
  SHA-256 do segredo e um prefixo curto para exibição. A criação vai para a
  auditoria.
- **CA-02 Escrita só no Stage.** A escrita só vale com `APP_ENV` igual a
  `stage` ou `staging`. Com qualquer outro valor (produção, o padrão
  `development`, vazio), criar chave de escrita responde 403, e uma chave de
  escrita que já exista só consulta.
- **CA-03 Uso.** `Authorization: Bearer fcapi_...` autentica como o dono da
  chave. Chave inexistente, revogada, vencida ou de usuário inativo responde
  401. A matriz de permissões do usuário continua valendo.
- **CA-04 Limites.** Chave de leitura só usa GET e HEAD; outros métodos
  respondem 403. Nenhuma chave usa `/api/v1/auth/*` (exceto `/auth/me`) nem
  `/api/v1/admin/*`, que respondem 403. Tempo real (WebSocket) não aceita
  chave.
- **CA-05 Listagem e revogação.** `GET /api/v1/admin/chaves-api` lista as
  chaves sem segredo (nome, escopo, prefixo, dono, criação, vencimento, último
  uso, situação). `DELETE /api/v1/admin/chaves-api/{id}` revoga na hora e vai
  para a auditoria. `GET /api/v1/admin/chaves-api/opcoes` informa se o
  ambiente permite escrita e os limites de validade.
- **CA-06 Tela.** Na aba Usuários de Configurações, só para administrador, um
  painel cria, lista e revoga chaves. O segredo aparece uma vez com botão de
  copiar. A opção de escrita fica desabilitada quando o servidor não permite.
- **CA-07 Último uso.** O último uso é gravado no máximo a cada 10 minutos por
  chave.
- **CA-08 Conferência em Stage.** Depois do merge e do deploy, o administrador
  cria uma chave de escrita em Stage. Com ela, uma consulta e uma gravação
  funcionam, e `/admin` responde 403. Depois de revogada, a mesma chave
  responde 401.

## Fora do escopo

- Chave com permissões menores que as do dono.
- Chave de escrita em produção.
