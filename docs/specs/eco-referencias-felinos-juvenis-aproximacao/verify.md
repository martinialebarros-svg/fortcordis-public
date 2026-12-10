# Verificação

Implementação e validação local em 10/12/2026, branch `claude/project-thread-avfeeo`, base `origin/stage` (`ed05cd0`). Fonte numérica conferida contra o texto completo da Tabela 3 corrigida (Europe PMC, PMC5032876, "corrected on 1 Sep 2016"); os valores de 2,0–3,0 kg coincidem com os já existentes no repositório (`echo_low_weight_reference.py` e `_FELINE_LA_AO_PI95`).

| Critério | Status | Evidência |
| --- | --- | --- |
| CA-001 | aprovado local | `test_tabulated_weights_match_the_source_table` e `test_intermediate_weight_interpolates_between_table_rows` (2,0 / 3,5 / 2,75 kg) |
| CA-002 | aprovado local | testes de janela etária (17 semanas a 11 meses e 3 semanas), peso 1,99/3,51/inválido, técnica 2D e AE/Ao sem método |
| CA-003 | aprovado local | `*_min/max` nulos, `aplicar_referencia_eco` sem `ref_min/ref_max`; card no frontend `bg-white`, sem "Acima da faixa" |
| CA-004 | aprovado local | PDF sintético renderizado e inspecionado (gata fictícia de 7 meses, 2,9 kg): "Aprox." nas 10 medidas, citação de Häggström e nota de raça pura/aproximação |
| CA-005 | aprovado local | `echo-feline-juvenile-approximation.test.ts` reproduz os mesmos números do teste Python (incluindo 2,75 kg) |
| CA-006 | pendente | Merge em `stage` (PR #113, `336384f`); `Deploy to Stage (VPS)` run `48482596680` aprovado. Conferência autenticada não feita: credencial de Stage e de produção deste ambiente expirada ("Credenciais invalidas"). Promovido por decisão do usuário (PR #112, `f994665`, label `promocao-com-pendencia`); `Deploy to VPS` run `48537611379` aprovado. Falta abrir um laudo fictício (gato de 7 meses, ~3 kg, modo M) em produção e ver "Aprox." |

## Testes e verificações

- Backend focado: `test_echo_feline_juvenile_approx.py` (8), `test_echo_feline_pediatric*.py`, `test_echo_reference_resolver.py`, `test_echo_low_weight_reference.py`, `test_pdf_laudo_low_weight.py`, `test_pdf_laudo_echo_measurements.py`: aprovados.
- Backend completo (`DATABASE_URL=sqlite://`): sem falhas novas. 10 arquivos (Google Maps e portal) não coletam neste ambiente por falta de variáveis de configuração; o mesmo acontece sem a mudança.
- Testes antigos atualizados porque afirmavam ausência total de faixa para 7–11 meses com 2,25–3 kg: `test_pdf_laudo_low_weight.py` (dois testes), `test_echo_feline_pediatric_lad.py`, `echo-feline-pediatric-reference.test.ts`, `echo-feline-pediatric-lad-reference.test.ts`, `ReferenciaComparison.pediatric.test.tsx`. Os casos abaixo de 2 kg mantêm a afirmação original.
- Frontend: `npx vitest run --maxWorkers=2` com 3.238 testes aprovados; `npm run lint` e `npx tsc --noEmit` aprovados.

A coluna foi renomeada de `Estado` para `Status` porque `scripts/ci/check_promotion_verify_pending.py` só lê tabelas com coluna `Status`; com `Estado`, a pendência de CA-006 passava sem aviso na promoção (observado no PR #112).

Nenhum laudo real foi alterado ou emitido; não há migração nem escrita no catálogo.
