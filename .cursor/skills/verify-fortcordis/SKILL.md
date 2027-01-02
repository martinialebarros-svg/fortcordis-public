---
name: verify-fortcordis
description: "Sobe uma instancia local descartavel do Fort Cordis e dirige login, agenda, ordem de servico, baixa e preco por regiao. Use quando for preciso provar que uma mudanca de agenda, financeiro, clinica ou preco funciona antes do PR."
---

# Verificar o Fort Cordis

A superficie principal e o sistema web da equipe (Next.js em `/`, agenda, ordens e financeiro) sobre a API FastAPI. O servico de WhatsApp fica de fora desta verificacao. Duas instancias podem rodar juntas: cada `launch` escolhe porta, banco e pasta proprios. Nao dirija uma instancia que este comando nao tenha iniciado, e nunca aponte `DATABASE_URL` para stage ou producao.

Rode os comandos na raiz do repositorio, com o Python que tem `backend/requirements.txt` e `backend/requirements-test.txt` instalados.

## Launch

```bash
python verification/fortcordis_verify.py launch
```

O comando cria `verification/.run/<id>/fortcordis.sqlite`, aplica o schema, semeia somente dados sinteticos e sobe a API em `127.0.0.1` com `AUTH_PROVIDER=legacy`. Nao ha chave do Google: `GOOGLE_MAPS_AGENDA_CACHE_FIRST=true` faz a agenda resolver localmente, sem chamada paga. A saida JSON traz `instance`, `base_url` e `evidence_dir`. A API esta pronta quando `/health` responde `"database": "connected"`.

Usuario semeado: `verificacao@fortcordis.invalid`. A senha padrao e `verificacao-local-somente` (ou `VERIFY_ADMIN_PASSWORD`, se vier no ambiente). Ela existe so nesse SQLite.

`python verification/fortcordis_verify.py ui` sobe o Next na porta livre seguinte, com `API_BACKEND_URL` apontando para essa API, e exige `frontend/node_modules` (`npm ci --prefix frontend`) e o Chrome.

## Doctor

```bash
python verification/fortcordis_verify.py doctor
```

Confere se o processo gravado ainda existe, se `/health` ve o banco e se o arquivo SQLite daquela instancia esta no lugar. Se falhar, nao continue o drive.

## Drive

```bash
python verification/fortcordis_verify.py drive
python verification/fortcordis_verify.py ui
```

`drive` usa o mesmo login de formulario da tela (`POST /api/v1/auth/login` com cookie e `x-csrf-token`) e os mesmos endpoints que a agenda, a ordem de servico e a tabela de preco chamam. `ui` abre a tela de entrada no Chrome, preenche `#email` e `#password`, clica em Entrar e espera o link Agenda no painel.

A prova vai para `verification/evidence/<id>/jornada.json` e, no caso da tela, `login-ui.json` mais `login-ui.png`. O JSON registra cada passo e o estado resultante (id do agendamento, numero da OS, valor, status Pago).

Nao ha mock da API de negocio. O Google Maps nao e chamado. Um agendamento futuro como primeiro do dia continua dependendo de rota do Google; esta prova marca um dia de semana que ja passou, dentro do expediente, que e o caminho de registrar um atendimento ja ocorrido. Domingo e recusado.

## Evidence

Cada execucao deixa a prova em `verification/evidence/<id>/`. Guarde o JSON e, na tela, o PNG. A prova precisa mostrar a acao e o estado seguinte: senha errada rejeitada, agendamento lido de volta, OS com o valor da regiao, baixa com status Pago e a outra OS ainda Pendente. `cleanup` nao apaga essa pasta.

## Cleanup

```bash
python verification/fortcordis_verify.py cleanup
```

Encerra os processos gravados nessa instancia (API e, se existir, Next) e apaga o SQLite. Nao mata processo pelo nome. A pasta de evidencia permanece.

Para subir, dirigir e limpar numa tacada, deixando a prova:

```bash
python verification/fortcordis_verify.py prove
```

Os testes de preco e de expediente, sem servidor, sao:

```bash
python -m pytest verification/tests -q
```

Eles forcam `DATABASE_URL=sqlite://` antes de importar o aplicativo. Nao use esses testes com um banco remoto.

## Helpers

- `verification/fortcordis_verify.py` — launch, doctor, drive, ui, cleanup, prove
- `verification/prepare_instance.py` — schema e semente; so aceita SQLite local
- `verification/drive_journey.py` — jornada HTTP; recebe o caminho do `instance.json`
- `verification/ui/login_smoke.mjs` — Chrome via `playwright-core`, com `VERIFY_INSTANCE` e `VERIFY_UI_URL`

Para manter o mapa alinhado ao produto quando a tela mudar, use a skill `maintain-verification-skill`.
