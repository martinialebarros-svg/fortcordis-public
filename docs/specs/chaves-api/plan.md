# Plano

1. Modelo `ChaveApi` (`backend/app/models/chave_api.py`), tabela
   `chaves_api`, com a migração `20261225_117_chaves_api.py`. No Postgres a
   tabela fica com RLS ligado e sem acesso dos papéis `anon` e
   `authenticated`, como as demais tabelas novas.
2. `backend/app/core/chaves_api.py`: geração, hash, validação, regras de
   escopo, ambiente e rotas.
3. `get_current_user` (`backend/app/core/security.py`) reconhece o prefixo
   `fcapi_` antes do JWT e aplica as regras. `get_current_websocket_user`
   recusa a chave.
4. Rotas `backend/app/api/v1/endpoints/chaves_api.py`, montadas em
   `/api/v1/admin/chaves-api` antes do roteador `admin`.
5. Painel `frontend/components/configuracoes/ChavesApiPanel.tsx` na aba
   Usuários.
6. Testes: `backend/tests/test_chaves_api.py` e
   `frontend/components/configuracoes/ChavesApiPanel.test.tsx`.

## Riscos

- Uma chave vazada age como o dono até ser revogada. Mitigação: validade,
  revogação imediata, último uso visível, e escrita só no Stage.
- O deploy grava `APP_ENV=stage` no Stage (`scripts/deploy_prod_vps.sh`), mas
  não força `production` em produção, e o padrão do código é `development`.
  Por isso a escrita usa lista de permissão (`stage`, `staging`) e não lista
  de bloqueio: produção sem `APP_ENV` continua só lendo.
