# Mapa curto do Fort Cordis

Sistema que a equipe usa para marcar exames, atender, emitir laudo e controlar o que foi recebido. O site publico e app.fortcordis.com.br. Este mapa descreve o codigo, nao a rotina clinica.

## Stack

- API em `backend/`: Python, FastAPI, SQLAlchemy. Em desenvolvimento o banco padrao e SQLite (`backend/.env.example`). Stage e producao usam PostgreSQL.
- Tela em `frontend/`: Next.js 15, na porta 3002 (`npm run dev`). A tela encaminha `/api/v1` para `API_BACKEND_URL` (por padrao `http://127.0.0.1:8000`).
- WhatsApp em `whatsapp-stage-backend/`: servico a parte. A verificacao nova nao liga esse servico.
- Login da equipe: email e senha. O modo local e `AUTH_PROVIDER=legacy`. Supabase e o modo de stage/producao e fica desligado na verificacao.

## Como subir na maquina

1. `pip install -r backend/requirements.txt -r backend/requirements-test.txt`
2. Copiar `backend/.env.example` para `backend/.env` e manter `DATABASE_URL` em SQLite. Nao colocar senha nem URL de producao.
3. Na pasta `backend`: `python -m uvicorn app.main:app --host 127.0.0.1 --port 8000`
4. `npm ci --prefix frontend` e `npm run dev --prefix frontend`
5. Abrir `http://127.0.0.1:3002`. Em localhost a pagina inicial e o login da equipe.

O caminho automatico, com banco vazio e usuario de teste, e `python verification/fortcordis_verify.py prove`.

## Modulos que a operacao usa

- Login: `frontend/app/page-client.tsx` e `POST /api/v1/auth/login`.
- Agenda: `frontend/app/agenda` e `/api/v1/agenda`. Domingo fechado; dias uteis, no padrao, das 08:00 as 14:00.
- Ordem de servico: ao marcar o agendamento como Realizado, a API cria a OS com o preco do exame.
- Financeiro / baixa: `PATCH /api/v1/ordens-servico/<id>/receber` marca a OS como Pago.
- Clinicas, servicos e precos: cada clinica aponta para uma tabela (Fortaleza, regiao metropolitana, domiciliar ou personalizada). O preco negociado daquela clinica, quando existe, vale mais que a tabela da regiao.

Laudos, atendimento clinico, portal do tutor, portal da clinica, fiscal, logistica e o bot de WhatsApp existem e nao entram na jornada automatica nova.

## Testes e CI que ja existiam

- No deploy (push em `stage` ou `main`), o workflow sobe a API de qualidade e roda `python -m unittest discover` em `backend/tests`. Isso nao e um deploy a mais: ja faz parte do workflow de deploy, que continua intocado.
- Pull request para `stage` ou `main`: tipos e testes do frontend (`.github/workflows/frontend-ci.yml`), migracoes (`.github/workflows/migrations-ci.yml`), guardas de fluxo de branch, de especificacao (SDD) e de promocao.
- O frontend ja tem centenas de testes Vitest. Nao havia um caminho unico que entrasse com um usuario de teste, marcasse um exame, gerasse a OS e desse baixa.

## O que este acrescimo verifica

Ver `AGENTS.md` e `.cursor/skills/verify-fortcordis/SKILL.md`. O workflow `.github/workflows/agent-verification.yml` roda no pull request para `stage` e para `main`. Ele nao faz deploy e nao usa segredo.
