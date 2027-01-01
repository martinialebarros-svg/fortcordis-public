# Plano — suíte de testes local sem workers de segundo plano

## Fase única (configuração de teste)

1. Confirmar a causa: traceback do segfault com os workers vivos e
   reprodução isolada do `SingletonThreadPool` com 8 threads em `sqlite://`.
2. Criar `backend/tests/conftest.py` com
   `os.environ.setdefault("FORTCORDIS_PROCESS_ROLE", "api")` e o porquê
   documentado.
3. Rodar a suíte completa três vezes com uma sonda que registra o papel
   efetivo e as threads iniciadas.

## Rollback

Remover `backend/tests/conftest.py`. Nenhum código de produção muda.
