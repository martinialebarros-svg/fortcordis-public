# Fort Cordis — notas para agentes

Leia tambem `CLAUDE.md` e `docs/verificacao-agentes/mapa.md`.

## Branches

- `stage` e o ambiente de teste. `main` e producao e faz deploy a cada push.
- Crie a branch a partir de `stage` e abra o pull request **para `stage`**.
- Nao faca push nem merge em `main`. Producao entra depois, num pull request `stage` → `main` com merge commit, titulo `chore(release): promover <resumo>`.
- Hotfix de producao e a excecao: branch `hotfix/<slug>` ou label `hotfix`, mirando `main`, com backport para `stage` em seguida.
- Trabalhe numa worktree propria. O clone principal nao e area de ninguem.
- Mudanca em `backend/`, `frontend/` ou `scripts/` precisa de `docs/specs/<slug>/` (`intent.md`, `spec.md`, `plan.md`, `verify.md`). Ver `docs/SDD-WORKFLOW.md`.

## Verificar antes de pedir merge

Na raiz do repositorio, com as dependencias do backend instaladas:

```bash
python -m pytest verification/tests -q
python verification/fortcordis_verify.py prove
```

`prove` sobe uma API local com SQLite vazio, semeia um usuario sintetico, entra, recusa domingo, cria dois agendamentos, gera as ordens de servico com o preco da regiao, da baixa numa delas e apaga o banco. A prova fica em `verification/evidence/<id>/jornada.json`.

Para a tela de login, com `npm ci --prefix frontend` e o Chrome instalados:

```bash
python verification/fortcordis_verify.py launch
python verification/fortcordis_verify.py ui
python verification/fortcordis_verify.py cleanup
```

O roteiro completo, com o que cada funcao prova e o que ainda nao e clique, esta em `.cursor/skills/verify-fortcordis/SKILL.md`.

## O que nao fazer

- Nao use credencial, banco ou dado de producao. Nao aponte `DATABASE_URL` para stage, Supabase ou a VPS.
- Nao acrescente passo de deploy num workflow. Push em `stage` e em `main` ja dispara `.github/workflows/deploy-stage.yml` e `deploy.yml`.
- A verificacao nova nao precisa de secret no GitHub. A senha do usuario de teste e criada dentro do SQLite descartavel.

## CI

`.github/workflows/agent-verification.yml` roda em pull request para `stage` e para `main`:

- `precos e horario` — pytest de preco por regiao e expediente da agenda
- `jornada operacional` — `prove`
- `login na tela` — Chrome abre o login, entra e ve o link Agenda

Nenhum desses jobs publica o sistema. Para o merge ficar bloqueado quando um deles falhar, a protecao da branch `stage` (e, se quiserem, `main`) precisa exigir esses tres checks. Isso e configuracao do GitHub, nao do codigo.
