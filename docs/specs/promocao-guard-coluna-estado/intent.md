# Intenção

O `promotion-verify-guard` deixou passar uma pendência real. Na promoção do
PR #112, o critério CA-006 de `eco-referencias-felinos-juvenis-aproximacao`
estava `pendente`, e o check `criterios-devem-estar-fechados` passou.

## Causa

`scripts/ci/check_promotion_verify_pending.py` só lê tabelas com uma coluna
chamada `Status`. Os `verify.md` do repositório usam dois nomes: 16 tabelas
usam `Status` e 12 usam `Estado`. As tabelas com `Estado` ficavam invisíveis
para o gate.

## Fora do escopo

- Outros nomes de coluna. `Resultado` continua ignorado de propósito, porque é o
  nome das tabelas de etapas, que não são critérios.
- Mudar o vocabulário de status ou os `verify.md` existentes.
