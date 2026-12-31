# Plano — testes do scheduler de push sem depender da trava global

## Fase única (testes)

1. Confirmar a hipótese: verificar que os workers sobem durante a suíte
   (startup do app via `TestClient`, papel `all`) e reproduzir o sintoma
   segurando a trava global antes de rodar o módulo de teste.
2. Em `backend/tests/test_push_scheduler_service.py`: `setUp` com
   `patch.object(push_scheduler_service, "_SCHEDULER_RUN_LOCK", threading.Lock())`
   e `addCleanup`, valendo para todos os testes da classe.
3. Teste novo para o retorno antecipado quando a trava local está ocupada.
4. Rodar a reprodução antes e depois e a suíte completa três vezes.

## Rollback

Reverter o PR. Só arquivos de teste e documentação mudam.
