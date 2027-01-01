# Intenção

O teste "associa premissas ao recorte exato e deixa todos os campos
desconhecidos nos demais", em `frontend/app/gestao/page.test.tsx`, confere que
premissas salvas para um recorte não valem para outro. Para montar o "outro
recorte", ele troca a data final pela data fixa `2027-01-01`.

O recorte original usa a data de hoje como data final. Em 1º de janeiro de
2027, as duas datas coincidiram, os recortes ficaram iguais e o teste falhou.
Isso barrou o `quality-gate` do deploy da `stage`, e nenhum deploy chegou ao
Stage.

A correção troca a data fixa por `1999-12-31`, que nunca coincide com o dia
atual.

## Fora do escopo

- Qualquer mudança no código da tela de Gestão ou em outros testes.

## Risco

Nenhum para o sistema. Muda só um valor de exemplo dentro do teste.
