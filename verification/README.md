# Verificacao local

Comandos, na raiz do repositorio:

```bash
python -m pytest verification/tests -q
python verification/fortcordis_verify.py prove
```

O mapa do sistema esta em `docs/verificacao-agentes/mapa.md`. O roteiro que um agente deve seguir esta em `.cursor/skills/verify-fortcordis/SKILL.md`.

Nao ha secret. O banco e um SQLite criado em `verification/.run/` e apagado no `cleanup`. A prova permanece em `verification/evidence/`.
