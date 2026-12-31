# Cobertura e decisões

Inventário estático em 28/11/2026: 63 campos quantitativos no editor (incluindo calculados e ambas as técnicas), além dos parâmetros do painel de hipertensão pulmonar. Antes desta alteração, 23 campos não tinham entrada no mapa da comparação, embora aparecessem na prévia/PDF. A ausência de conexão não significa existência de intervalo normal publicado. As linhas atuais do banco não foram auditadas nem alteradas; o catálogo bruto é preservado.

## Referências acrescentadas

| Espécie/população | Parâmetro | Estatística e aquisição |
| --- | --- | --- |
| Felinos, 6–16 semanas | AE: diâmetro máximo | Gunther-Harrington 2021, suplemento 1: 6,5–11,4 mm, intervalo da coorte. 2D longo direito de 4 câmaras, fim da sístole antes da abertura mitral; protocolo sem sedação. A seleção é independente do modo do VE e de AE/Ao. Passa de 18 para 19 medidas pediátricas disponíveis conforme método. |
| Felinos adultos | TAPSE | Spalla 2017: 9,02 ± 2,18 mm; média ± DP dos controles, M anatômico apical. Peso recomendado pelos autores: 3,7–5,2 kg. |
| Felinos adultos | MAPSE | Spalla 2017: lateral 5,89 ± 0,65 mm ou septal 5,22 ± 0,59 mm; sítios distintos, média ± DP, mesma restrição de peso. |
| Felinos adultos | Fração de encurtamento do AE | Machado 2024: 29,4 ± 4,5% em M curto ou 29,4 ± 5,5% em 2D longo. Médias ± DP; métodos não intercambiáveis. |
| Felinos adultos | AE: diâmetro máximo | Machado 2024: mediana 14,8 mm, IIQ 13,6–15,6 mm, 2D longo no fim da sístole. IIQ não é intervalo individual nem domínio de elegibilidade. |
| Cães adultos, 2,2–95 kg | DIVEd normalizado em modo M | Cornell 2004, tabela 3: intervalo de predição de 95%, 1,27–1,85 para DIVEd[cm]/peso[kg]^0,294. Exige índice compatível com a dimensão atual. |
| Cães, 2–7 anos, 4,4–33,3 kg | Vmax pulmonar | Petrus 2010, quadro 2: 0,95 ± 0,18 m/s, média ± DP, PW paraesternal esquerda cranial, amostra intrapulmonar próxima às cúspides, sem sedação. |

Fontes e exclusões detalhadas em [literatura felina](literature-feline.md) e [literatura canina](literature-canine.md). Não foi demonstrado ranking mundial de adoção. Os estudos são selecionados pela correspondência com o parâmetro e pela evidência primária acessível.

## Ampliação canina de 29/12/2026

| Parâmetro | Comparação ou consulta |
| --- | --- |
| Diâmetro máximo do átrio esquerdo | IP95% de Treibert em 2D paraesternal direito, eixo curto no início da diástole, conforme peso e aquisição. |
| Raiz aórtica | IP95% de Wiegel para Pug no método sueco confirmado. Média ± DP de Hansson para consulta da coorte de Cavalier King Charles Spaniel. |
| VDF e VSF | Consulta de Serres em mL/m² para a coorte saudável e de Romito em mL para Pug, ambas por Teichholz em modo M. |
| Onda E, onda A, E/A e TD | P10–P90 de Schober e Luis Fuentes em cinco faixas etárias, a partir dos três meses, conforme técnica. |
| TRIV | P10–P90 por idade para a diferença dos dois tempos com ECG. A referência existente de Pereira corresponde ao fim do fluxo e mantém seu próprio domínio. |
| E/TRIV | Cortes de Schober por cardiopatia e desfecho, para consulta em traçado simultâneo, com unidade cm/s por ms. |
| e′, a′, e′/a′ e E/e′ | Consultas separadas para Maltês (anel lateral), Whippet norte-americano (basal lateral em três câmaras) e Buldogue Francês (anel septal), conforme os desfechos publicados. |

## Proteções e lacunas reconciliadas

- Todas as idades foram consideradas na busca e no domínio de aplicação. Não há autorização para preencher lacunas de filhotes ou idosos por extrapolação de adultos. Para estudos explicitamente adultos sem extremos etários, a barreira de 12 meses é política conservadora do sistema, não idade de inclusão publicada nem validação específica de pacientes geriátricos.
- Fontes diastólicas recebem idade/peso atual: Disatian admite 3 meses–19 anos; Ward, Pereira, Choi, Wess e Kiatsilapanan têm domínios próprios. Método salvo não substitui a população. O RI E de Chompoosan permanece consulta neutra porque a idade dos 120 controles não foi reconciliada; o critério dos Bull Terriers não foi atribuído aos controles.
- Catálogo adulto e 2D canino não são aplicados a idade ausente/ambígua ou em crescimento. A IA também rejeita fonte adulta em contexto etário inválido e não passa a receber os novos dados descritivos como limites diagnósticos.
- `Ao_nivel_AP` deixa de herdar automaticamente a faixa de `Aorta`: nível/vista diferentes exigem fonte própria. Nenhuma medida é apagada.
- Diâmetros atriais malformados não liberam consulta após conversão; LAD 2D confirmado e FSAE M derivada do mesmo par são incompatíveis. O valor de Cornell é comparado antes de arredondar e exibido com precisão suficiente para explicar cores próximas dos limites.
- TAPSE/MAPSE, diâmetro/função atrial e fluxo pulmonar têm confirmações próprias. Edição/reimportação das origens invalida a confirmação relacionada, sem apagar os valores.
- A comparação mostra também diâmetro mínimo do AE e fluxo auricular preenchidos, com ausência explícita de faixa reconciliada. Não se calcula LAD mínimo a partir de estatísticas agregadas de FSAE.

## Parâmetros sem nova faixa automática

| Grupo | Decisão baseada na revisão |
| --- | --- |
| FE Teichholz e volumes Teichholz 2D | As referências de Simpson se destinam a medidas obtidas por Simpson. As novas consultas de volume Teichholz são específicas do modo M. |
| Espessuras 2D adultas | Não copiar limites de modo M. Manter fonte pediátrica específica quando aplicável. |
| AP/AP-Ao e diâmetros da AP direita | Grosso 2023 identificado, porém tabelas/domínio completos não obtidos nesta pesquisa; nenhum número retirado apenas do resumo para implantação. Painel HP existente permanece contextual. |
| MAPSE canino | IC da média/limiares em Schober não são RI universal; RI de English Springer Spaniel não é referência de todas as raças. |
| Fluxo aórtico canino | Petrus contém discrepância entre resumo e quadro 2. Nenhuma versão escolhida silenciosamente como comparador. |
| Saídas adultas felinas e fluxo auricular | Extremos observados e limiares de coortes patológicas não convertidos em normalidade. Fontes de contexto existentes não equivalem a intervalo aplicado. |
| Cães em crescimento | A cobertura de fluxo transmitral de Schober começa aos três meses. A de Doppler tecidual depende da coorte e do sítio. A aplicação dos modelos estruturais Cornell, Visser e Treibert exige idade adulta. |
| Gradientes, regurgitações, dp/dt, PAD/PSAP | Dependem de local, carga, doença e qualidade do sinal. Diretrizes e painel HP são contexto distinto de RI de normalidade; sem faixas inventadas para preencher a interface. |

Os dados descritivos são exibidos com fonte e estatística, em apresentação neutra. As cores dos intervalos elegíveis indicam posição numérica e não diagnóstico ou estadiamento.
