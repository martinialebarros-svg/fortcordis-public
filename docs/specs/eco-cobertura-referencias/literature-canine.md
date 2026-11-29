# Evidência canina — revisão em 28/11/2026

Escopo: referências para medidas já presentes no sistema. Nenhum ranking de adoção mundial foi medido. A seleção considera fonte primária verificável, população e aquisição compatíveis, e distinção entre intervalo de predição, intervalo de referência e estatística descritiva. Os comparadores não estabelecem diagnóstico.

## Fontes adicionadas

| Campo | Fonte e localização | Estatística adotada | População e aquisição | Aplicação no sistema |
|---|---|---|---|---|
| DIVEd_normalizado | Cornell et al. 2004, Tabela 3 e explicação na p.314; DOI [10.1111/j.1939-1676.2004.tb02551.x](https://doi.org/10.1111/j.1939-1676.2004.tb02551.x); [reprodução integral do artigo](https://www.academia.edu/18747708/Allometric_Scaling_of_M_Mode_Cardiac_Measurements_in_Normal_Adult_Dogs) | IP95% **1,27–1,85**, constante para DIVEd[cm]/peso[kg]^0,294 | 494 cães adultos, 2,2–95 kg; modo M. Inclui 60 animais sedados; não afirmar coorte inteiramente não sedada. | Modo M explícito, idade adulta confirmada, peso no domínio e índice compatível com a fórmula atual. Tolerância de 0,005 contempla apresentação com duas casas. Comprimentos chegam normalizados em mm; flags de unidade de origem não reconvertem a medida. |
| Vmax_pulmonar | Petrus et al. 2010, Métodos pp.587–588 e Quadro 2 p.589; DOI [10.1590/S0100-736X2010000700013](https://doi.org/10.1590/S0100-736X2010000700013); [texto integral](https://www.scielo.br/j/pvb/a/JVtpYsn7zbTBB6xmpRXKVLs/?format=html&lang=pt) | **0,95 ± 0,18 m/s**, média ± DP; sem limites individuais | 30 cães, 2–7 anos, 4,4–33,3 kg, não sedados. PW paraesternal esquerda cranial, corte longitudinal da via de saída do VD; amostra intrapulmonar próxima às cúspides; média de 3–5 ciclos, correção angular quando necessária. | Exige protocolo `Pulmonar_fluxo_metodo=petrus2010_pw_esquerda_cranial` e domínio demográfico. Consulta neutra, sem min/max ou classificação automática. |

Cornell descreve adultos, sem extremos cronológicos publicados. O guard ≥12 meses é uma política conservadora de aplicação, identificada como tal; não é um limite extraído da coorte nem uma garantia individual de maturidade. Não extrapolar a filhotes. Ausência ou ambiguidade de idade, peso, método ou fórmula mantém o comparador indisponível.

Petrus não foi adotado para **Vmax_aorta**: o resumo informa 1,22 ± 19,38 m/s, enquanto o Quadro 2 traz 1,26 ± 0,13 m/s. A divergência foi confirmada visualmente na [imagem oficial do Quadro 2](https://minio.scielo.br/documentstore/1678-5150/JVtpYsn7zbTBB6xmpRXKVLs/8737a3d54136a9928ee919d32c3fc347a1d4b31e.gif). Não corrigir silenciosamente o artigo nem escolher uma versão. A média pulmonar é consistente entre resumo e tabela.

## Candidatos que permanecem sem implantação

- **AP e AP/Ao:** Grosso et al. 2023, [DOI 10.1016/j.jvc.2023.09.003](https://doi.org/10.1016/j.jvc.2023.09.003), estudo prospectivo de 269 cães. O [PDF do repositório institucional](https://arpi.unipi.it/retrieve/a12d43f7-9fcf-4aa7-81dc-132ff98d3272/Grosso%20-%20Echo%20reference%20range%20RPA%20and%20MPA%20dogs%20-%20JVC%202023.pdf) foi localizado, mas o acesso integral retornou HTTP403 nesta revisão. Sem tabela completa, expoente e domínio confirmados, nenhum número foi acrescentado. MPA/Ao usa aorta ascendente; RPA/Aod usa anel aórtico, denominadores distintos.
- **MAPSE:** Schober & Luis Fuentes 2001, [DOI 10.1111/j.1740-8261.2001.tb00904.x](https://doi.org/10.1111/j.1740-8261.2001.tb00904.x), apresenta intervalos de confiança de médias por porte, não intervalos individuais. As antigas faixas estreitas permanecem bloqueadas. Dickson et al. 2017, [DOI 10.1016/j.jvc.2017.04.003](https://doi.org/10.1016/j.jvc.2017.04.003), estuda 42 English Springer Spaniels adultos e não autoriza generalização para todas as raças; tabelas integrais não confirmadas nesta revisão.
- **Pediatria canina:** Huk et al. 2026, [DOI 10.1016/j.tvjl.2026.106882](https://doi.org/10.1016/j.tvjl.2026.106882), [PubMed](https://pubmed.ncbi.nlm.nih.gov/42735743/), acompanha 13 cães pequenos em crescimento, de 2 a 18 meses. A publicação informa limitações das constantes adultas, mas coeficientes e tabelas integrais não foram obtidos. Não constitui suporte para extrapolar Cornell/Visser a filhotes nem para uma referência universal pediátrica.
- **EPSS, volumes e FE por raça:** Bagardi et al. 2025, [DOI 10.1292/jvms.24-0268](https://doi.org/10.1292/jvms.24-0268), [PDF primário](https://www.jstage.jst.go.jp/article/jvms/87/4/87_24-0268/_pdf/-char/en), traz referências para Golden Retrievers adultos. Não foi generalizado. Volumes e FE por Simpson não são comparadores para Teichholz; velocidades aórticas apresentam descrição de método divergente entre Métodos e Discussão.

## Cobertura existente preservada

Visser et al. 2019, [DOI 10.1111/jvim.15562](https://doi.org/10.1111/jvim.15562), [integral primário](https://pmc.ncbi.nlm.nih.gov/articles/PMC6766555/), já fundamenta dimensões/FS por vista 2D e FS em modo M. Critério de inclusão ≥1 ano; idade observada 1,1–16,5 anos; peso 2,6–67,8 kg. Não duplicar métodos nem tratar extremos de uma fonte como população de outra.

TAPSE Visser2015 e módulo diastólico já possuem protocolos específicos. Para Chompoosan2022, não transferir idade/peso dos Bull Terriers aos 120 controles multirraciais: são grupos distintos. A revisão não confirmou extremos etários/peso destes controles; a consulta numérica permanece neutra conforme política da entrega.

Artefatos locais ignorados: `output/echo-reference-coverage-20261128/canine-sources/`, incluindo HTML primário de Visser2019, HTML Petrus e imagem do Quadro2 inspecionada. Os arquivos de aquisição não entram no produto. Não houve alteração de registros clínicos reais nem publicação por esta revisão.
