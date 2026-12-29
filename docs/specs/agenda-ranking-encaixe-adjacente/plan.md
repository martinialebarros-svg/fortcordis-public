# Plano

## Fase 1 — Ordenação no motor de sugestão

- Calcular `prioridade_encaixe` e `folga_encaixe_min` em cada candidato já aprovado.
- Ordenar dia ocupado por prioridade, folga e início.
- Manter a ordenação antiga quando o dia não tem atendimento.
- Aplicar o corte de `limite` depois da nova ordem.

Rollback: restaurar o `sort` anterior em `sugestoes.py`.

## Fase 2 — Panorama do assistente

- Classificar data com `adjacente_regiao` como âncora.
- No teto de 2 itens por data, preferir encaixes de mesma clínica ou mesma região/rota.

Rollback: restaurar classificação e seleção em `ofertas.py`.

## Fase 3 — Testes e verificação

- Cobrir o exemplo Vet World / Casa Pet, o teto de exibição, a prioridade da mesma clínica e o dia vazio.
- Rodar os testes de sugestão já existentes.

## Fora desta entrega

- Recalcular rotas, alterar duração ou abrir horários novos.
- Mudança visual no painel do assistente.
