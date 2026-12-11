# Verificação

Implementação e validação local em 10/12/2026, branch `claude/project-thread-avfeeo`, base `origin/stage` (`ed05cd0`). Fonte numérica conferida contra o texto completo da Tabela 3 corrigida (Europe PMC, PMC5032876, "corrected on 1 Sep 2016"); os valores de 2,0–3,0 kg coincidem com os já existentes no repositório (`echo_low_weight_reference.py` e `_FELINE_LA_AO_PI95`).

| Critério | Status | Evidência |
| --- | --- | --- |
| CA-001 | aprovado local | `test_tabulated_weights_match_the_source_table` e `test_intermediate_weight_interpolates_between_table_rows` (2,0 / 3,5 / 2,75 kg) |
| CA-002 | aprovado local | testes de janela etária (17 semanas a 11 meses e 3 semanas), peso 1,99/3,51/inválido, técnica 2D e AE/Ao sem método |
| CA-003 | aprovado local | `*_min/max` nulos, `aplicar_referencia_eco` sem `ref_min/ref_max`; card no frontend `bg-white`, sem "Acima da faixa" |
| CA-004 | aprovado local | PDF sintético renderizado e inspecionado (gata fictícia de 7 meses, 2,9 kg): "Aprox." nas 10 medidas, citação de Häggström e nota de raça pura/aproximação |
| CA-005 | aprovado local | `echo-feline-juvenile-approximation.test.ts` reproduz os mesmos números do teste Python (incluindo 2,75 kg) |
| CA-006 | aprovado em produção | Conferido em 11/12/2026 em produção (`main` `f994665`, `Deploy to VPS` run `48537611379`), sem Stage, por decisão do usuário (PR #112, label `promocao-com-pendencia`). Laudo fictício de gato de 7 meses e 3 kg, VE em modo M e AE/Ao 2D em eixo curto no início da diástole. Tela e PDF mostram "Aprox." nas 10 medidas, com os valores da linha de 3,0 kg da Tabela 3. Detalhes em "Conferência em produção (CA-006)" |
| CA-007 | aprovado local | `ReferenciaComparison.pediatric.test.tsx`: gato de 7 meses e 3 kg sem legenda de cores; coorte de 3 meses mantém a legenda. 285 testes dos componentes de laudo, lint e tsc aprovados. Falta conferir em Stage após o merge (pendente) |

## Conferência em produção (CA-006)

Feita em 11/12/2026 com o usuário admin de produção. Nenhum laudo, paciente ou tutor foi criado: o laudo fictício ficou só no editor de novo ecocardiograma, que grava um rascunho privado de recuperação (`/laudos/editor-drafts`), e o PDF saiu pela prévia ("PRÉVIA - NÃO EMITIDO"). Os três rascunhos de teste foram encerrados no fim (`/close`). As únicas escritas foram nesses rascunhos.

Como foi feito: a API e os dados são os de produção (`app.fortcordis.com.br`). A tela foi o frontend do commit de produção (`f994665`) rodando localmente com `API_BACKEND_URL` apontado para a API de produção. O navegador não consegue entrar direto no domínio porque a sessão deste ambiente é um cabeçalho `Authorization`, e o middleware do Next exige cookie. O PDF foi renderizado pelo backend de produção (`POST /laudos/editor-drafts/{id}/preview`).

Paciente fictício: "TESTE CA-006 FICTICIO", felino, idade informada "7 meses", 3 kg. VE em modo M; AE/Ao "2D, eixo curto paraesternal direito, início da diástole".

| Medida | Valor digitado | Tela | PDF | Tabela 3 (3,0 kg) |
| --- | --- | --- | --- | --- |
| DIVEd | 14,5 mm | Aprox. 11,40–17,80 mm | Aprox. 11,40–17,80 mm* | 11,4–17,8 |
| SIVd | 3,8 mm | Aprox. 2,70–4,70 mm | Aprox. 2,70–4,70 mm* | 2,7–4,7 |
| PLVEd | 3,8 mm | Aprox. 2,60–4,50 mm | Aprox. 2,60–4,50 mm* | 2,6–4,5 |
| DIVEs | 7,5 mm | Aprox. 5,10–11,70 mm | Aprox. 5,10–11,70 mm* | 5,1–11,7 |
| SIVs | 6,0 mm | Aprox. 4,10–7,90 mm | Aprox. 4,10–7,90 mm* | 4,1–7,9 |
| PLVEs | 6,2 mm | Aprox. 4,30–7,90 mm | Aprox. 4,30–7,90 mm* | 4,3–7,9 |
| Encurtamento (Delta D / %FS) | 48,3 % | Aprox. 28,00–62,00 % | Aprox. 28,00–62,00 %* | 28–62 |
| Aorta | 8,5 mm | Aprox. 6,70–10,70 mm | Aprox. 6,70–10,70 mm* | 6,7–10,7 |
| Átrio esquerdo | 11,0 mm | Aprox. 7,20–12,70 mm | Aprox. 7,20–12,70 mm* | 7,2–12,7 |
| AE/Ao | 1,29 (calculado) | Aprox. 0,86–1,42 | Aprox. 0,86–1,42* | 0,86–1,42 |

- Tela (aba Referências): aviso "Gato em crescimento · 4 a 11 meses · aproximação por adultos", cards em fundo neutro, sem selo de dentro/acima/abaixo, cada card com "Faixa de adultos usada apenas como aproximação; sem classificação automática." e a citação de Häggström et al. 2016, Tabela 3 corrigida.
- PDF (1 página): idade "7m (estimada)", peso "3.0 kg"; "Aprox." nas 10 linhas; nas referências bibliográficas, Häggström et al. (2016) com DOI 10.1111/jvim.14569 e a nota "* Gato em crescimento (após 16 semanas e antes de 12 meses): faixas de gatos adultos de raça pura por peso [...] usadas apenas como aproximação. Não há intervalo publicado para esta idade; sem classificação automática." A nota "Referência de adultos não aplicada a paciente em crescimento" não aparece.
- Contraprova (CA-002) numa rodada intermediária, sem escolher o método do AE/Ao: a tela pediu "Confirme AE/Ao 2D em eixo curto na diástole inicial." e o PDF mostrou `--` em Aorta, Átrio esquerdo e AE/Ao, mantendo "Aprox." nas medidas do VE.
- Observação, sem bloqueio: a legenda fixa no rodapé da comparação continua exibindo "Dentro/Acima/Abaixo da faixa da coorte", embora nenhum card da aproximação use essas marcações.

As capturas de tela e o PDF não foram commitados: mostram assinatura e e-mail do usuário, e o repositório é público.

## Testes e verificações

- Backend focado: `test_echo_feline_juvenile_approx.py` (8), `test_echo_feline_pediatric*.py`, `test_echo_reference_resolver.py`, `test_echo_low_weight_reference.py`, `test_pdf_laudo_low_weight.py`, `test_pdf_laudo_echo_measurements.py`: aprovados.
- Backend completo (`DATABASE_URL=sqlite://`): sem falhas novas. 10 arquivos (Google Maps e portal) não coletam neste ambiente por falta de variáveis de configuração; o mesmo acontece sem a mudança.
- Testes antigos atualizados porque afirmavam ausência total de faixa para 7–11 meses com 2,25–3 kg: `test_pdf_laudo_low_weight.py` (dois testes), `test_echo_feline_pediatric_lad.py`, `echo-feline-pediatric-reference.test.ts`, `echo-feline-pediatric-lad-reference.test.ts`, `ReferenciaComparison.pediatric.test.tsx`. Os casos abaixo de 2 kg mantêm a afirmação original.
- Frontend: `npx vitest run --maxWorkers=2` com 3.238 testes aprovados; `npm run lint` e `npx tsc --noEmit` aprovados.

A coluna foi renomeada de `Estado` para `Status` porque `scripts/ci/check_promotion_verify_pending.py` só lê tabelas com coluna `Status`; com `Estado`, a pendência de CA-006 passava sem aviso na promoção (observado no PR #112).

Nenhum laudo real foi alterado ou emitido; não há migração nem escrita no catálogo.
