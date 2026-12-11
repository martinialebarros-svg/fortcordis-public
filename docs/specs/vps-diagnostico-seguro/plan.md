# Plano — diagnóstico da VPS sem credenciais

## Fase única (script de suporte)

1. Teste `backend/tests/test_diagnostico_vps_sigilo.py` (unittest, roda no
   `unittest discover` da CI) executando o script em subprocesso com
   credenciais marcadoras: PostgreSQL inacessível e SQLite temporário.
   Confirmar que falha no script atual.
2. Em `backend/diagnostico_vps.py`: helpers `tipo_banco()` e `resumo_erro()`;
   seção de variáveis só com presença; trocar todos os `print(... {e})` pela
   categoria da exceção.
3. Rodar o teste novo e conferir uma saída de exemplo.

## Rollback

Reverter o PR. Não há dados, esquema nem comportamento da aplicação alterados.
