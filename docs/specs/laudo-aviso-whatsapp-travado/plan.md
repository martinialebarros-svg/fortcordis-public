# Plano

1. Dar chaves distintas à janela e ao controle de download.
2. Limitar a espera, liberar o fechamento e mostrar o resultado na página.
3. Reaproveitar a chave de idempotência em envio incerto, na lista e no detalhe.
4. Distinguir envio incerto de recusa no backend e não degradar no incerto.
5. Testar, publicar em Stage, conferir em navegador com resposta simulada e, após
   a ida para produção, conferir um envio real.

Rollback: reverter o commit. Não há migração nem alteração de dados.
