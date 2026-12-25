# Verificação

Base: `stage` em `6875b9d`.

| Critério | Status | Evidência |
| --- | --- | --- |
| CA-01 | aprovado localmente | `test_guarda_so_o_hash_e_mostra_o_segredo_uma_vez` e `test_validade_tem_limite_por_escopo`: o segredo começa com `fcapi_`, o banco guarda só o SHA-256 e o prefixo, e a validade acima do limite de cada escopo é recusada. |
| CA-02 | aprovado localmente | `test_escrita_so_grava_no_stage` e `test_chave_de_escrita_so_e_criada_no_stage`: com `production`, `development`, `prod`, `Producao` ou vazio, a escrita é recusada e a leitura continua; com `stage` e `STAGING`, grava. |
| CA-03 | aprovado localmente | `test_carrega_usuario_e_registra_uso`, `test_recusa_segredo_errado_revogada_expirada_e_usuario_inativo` e `test_chave_desconhecida_e_401`. |
| CA-04 | aprovado localmente | `test_leitura_so_consulta`, `test_rotas_de_sessao_e_administracao_bloqueadas`, `test_leitura` e `test_escrita` (via `get_current_user` numa app FastAPI de teste) e `test_websocket_recusa_chave`. |
| CA-05 | aprovado localmente | Rotas em `backend/app/api/v1/endpoints/chaves_api.py`, protegidas por `require_papel("admin")`; a resposta da criação é a única que leva `chave`. A conferência ponta a ponta fica em CA-08. |
| CA-06 | aprovado localmente | `ChavesApiPanel.test.tsx` (4 testes): lista sem segredo, cria e mostra o segredo uma vez, desabilita a escrita quando o servidor não permite, recusa validade acima do limite sem chamar o servidor e revoga após confirmação. |
| CA-07 | aprovado localmente | `INTERVALO_REGISTRO_USO` de 10 minutos em `carregar_chave`; o primeiro uso grava `ultimo_uso_em` (`test_carrega_usuario_e_registra_uso`). |
| CA-08 | pendente | Conferência em Stage depois do merge e do deploy: o administrador cria a chave na tela e a salva no formulário seguro do ambiente. |

## Regressão

- Backend: `python -m unittest discover -s backend/tests -p "test_*.py"` em
  Python 3.11: 2.971 testes, OK (156 pulados, os de Postgres).
- Migração: `test_migration_ci_cycle.py` e `test_critical_composite_indexes.py`
  OK.
- Frontend: `npx tsc --noEmit -p .` e `npx eslint components/configuracoes
  app/configuracoes --max-warnings=0` com código 0; `npx vitest run` com
  3.298 testes aprovados; `next build` concluído.
