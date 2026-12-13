# Plano

1. Escrever os testes de PG-01 e PG-02 e confirmar que PG-01 falha com o código atual.
2. Trocar a comparação fixa com `status` por uma tupla `COLUNAS_STATUS = ("status", "estado")`.
3. Rodar a suíte do gate e reproduzir o caso real da promoção #112.
4. Simular o gate sobre todos os `verify.md` para medir pendências novas.

## Rollback

Reverter o merge. O gate volta a ler só `Status`.
