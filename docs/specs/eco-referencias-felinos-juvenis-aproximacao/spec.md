# Especificação

## Requisitos

- RF-001: para felino com idade explícita (dias, semanas, meses ou anos com unidade) **acima de 16 semanas e abaixo de 12 meses** (365,25 dias), a consulta juvenil passa a ser uma aproximação por adultos em vez da coorte de Gunther-Harrington. 6–16 semanas continua com a coorte pediátrica sem mudança. Idade vaga ("filhote"), estimada só pelo ano ou faixa ("4–8 meses") não habilita números.
- RF-002: fonte única: Häggström et al. 2016, Tabela 3 corrigida (DOI 10.1111/jvim.14569; PMC5032876), coorte normal de gatos adultos de raça pura, limites de predição de 95%. Pesos tabulados 2,0 / 2,5 / 3,0 / 3,5 kg; entre eles, interpolação linear dos limites, arredondada a centésimos (mesma regra do frontend). Fora de 2–3,5 kg ou peso inválido: sem números.
- RF-003: medidas: DIVEd, DIVEs, SIVd, SIVs, PLVEd, PLVEs e encurtamento (modo M, exige `VE_tecnica_relatorio=modo_m`); AE, Aorta e AE/Ao (exigem `AE_Ao_metodo=2d_eixo_curto_diastole_inicial`). Não exige o protocolo pediátrico de Gunther-Harrington. Sem faixa para medidas 2D do VE, diâmetro máximo do AE, Doppler e demais.
- RF-004: as faixas são neutras: os campos genéricos `*_min/max` continuam nulos, a comparação não recebe cor nem "dentro/acima/abaixo", e o texto diz "Aprox." / "aproximação por adultos". O catálogo adulto editável continua bloqueado para menores de 12 meses.
- RF-005: o PDF mostra a faixa como `Aprox. x–y mm*`, cita Häggström et al. (2016) e acrescenta a nota de que são faixas de gatos adultos de raça pura usadas apenas como aproximação, sem intervalo publicado para a idade e sem classificação automática. A nota "Referência de adultos não aplicada a paciente em crescimento" não aparece quando a aproximação é exibida.
- RF-007 (11/12/2026, pedido do usuário): na tela de comparação, a legenda de cores (dentro/acima/abaixo) fica oculta quando a aproximação está em uso e nenhum outro cartão exibido tem cor. Se algum outro cartão (por exemplo, Doppler diastólico) tiver cor, a legenda continua.
- RF-006: backend (API/PDF) e frontend (tela de comparação e prévia) produzem os mesmos números para a mesma idade, peso e método.

## Contrato

A aproximação usa o mesmo transporte `pediatric_reference`, com `kind="adult_weight_approximation"`, `min_age_weeks=16`, `max_age_weeks=52`, `min_weight_kg=2`, `max_weight_kg=3.5`. Cada faixa tem `statistic="approximate_adult_prediction_interval"`, `source` e `doi` de Häggström. Ausência de `kind` continua significando a coorte de 6–16 semanas. Consumidores que colorem a posição só aceitam `published_cohort_reference_interval`, então a aproximação nunca recebe cor.

## Critérios de aceitação

- CA-001: com idade de 4 a 11 meses e peso de 2 a 3,5 kg, as 10 medidas aparecem com os valores da Tabela 3 nos pesos tabulados e interpolados entre eles.
- CA-002: peso fora de 2–3,5 kg, idade imprecisa ou técnica não confirmada não expõem números; 16 semanas ou menos continua com a coorte pediátrica; 12 meses ou mais continua com o fluxo adulto.
- CA-003: nenhum limite genérico de comparação, cor ou classificação é gerado para a aproximação.
- CA-004: PDF mostra "Aprox.", a citação de Häggström e a nota de raça pura/aproximação.
- CA-005: backend e frontend concordam nos números.
- CA-007: com a aproximação e sem outro cartão colorido, a legenda de cores não aparece; na coorte de 6–16 semanas ela continua aparecendo.
- CA-006: homologação em Stage com um laudo fictício de gato de 7 meses e ~3 kg.
