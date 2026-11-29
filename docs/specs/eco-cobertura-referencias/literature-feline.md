# Referências ecocardiográficas felinas — revisão de 28/11/2026

Escopo: campos existentes no Fort Cordis; fontes primárias. Não extrapolar adultos a filhotes nem transformar média/DP, IC ou extremos observados em intervalo individual. Evidência e implementação local abaixo não comprovam publicação nem adoção universal.

## Fontes incorporadas nesta rodada

### Spalla et al. 2017 — TAPSE/MAPSE descritivos

Primárias: https://doi.org/10.1111/jvim.14697 e https://pmc.ncbi.nlm.nih.gov/articles/PMC5435071/ . Cache `sources/spalla2017.xml` e `.txt`.

Tabela 1, apenas 27 controles saudáveis: TAPSE **9,02 ± 2,18 mm**; MAPSE parede livre **5,89 ± 0,65 mm**; MAPSE septal **5,22 ± 0,59 mm**. Média ± DP, sem limites individuais.

Modo M anatômico offline, apical esquerdo de quatro câmaras; cursor paralelo à parede livre do VD, parede livre do VE ou septo. Borda anterior; deslocamento basal no fim da diástole até apical no fim da sístole; média de cinco ciclos. Autores recomendam expressamente peso **3,7–5,2 kg**: domínio não inferido do IIQ. Idade mediana 4,8 anos (IIQ 2–7,9), sem extremos publicados; sedação não especificada. Software exige idade numérica >=12 meses por política conservadora, não por limiar do estudo.

A coluna estreita denominada “Reference interval (90% confidence interval)” não será comparador individual. Extremos observados também não são RI. Sem min/max, cores ou diagnóstico.

### Machado et al. 2024 — FSAE descritiva

DOI https://doi.org/10.1016/j.jvc.2024.08.002 ; registro https://pubmed.ncbi.nlm.nih.gov/39226671/ ; PDF primário aceito em Cambridge https://api.repository.cam.ac.uk/server/api/core/bitstreams/d1f18466-e6fd-48bd-8c8c-5baaef051818/content . Cache `sources/machado2024.pdf` e `.txt`.

Tabela 1/resultados, apenas 40 controles: modo M eixo curto na base cardíaca **29,4 ± 4,5%**; 2D eixo longo quatro câmaras **29,4 ± 5,5%**. Média ± DP; IC90 não é RI.

Vistas paraesternais direitas; bordas internas; média de três ciclos. Em 2D, diâmetros paralelos ao anel mitral: máximo no fim da sístole antes da abertura mitral, mínimo no fim da diástole. Métodos não intercambiáveis. Controles: idade mediana 5,8 anos (IIQ 2,8–11), peso mediano 4,3kg (IIQ 3,8–5,0). Extremos e sedação não especificados. Software exige idade numérica >=12 meses e peso positivo, **sem** usar IIQ como domínio. Seleção da técnica precisa corresponder à origem dos diâmetros quando FSAE é calculada.

Na mesma Tabela 1, LAD máximo dos 40 controles é **mediana 14,8 mm, IIQ 13,6–15,6 mm**. Aquisição 2D em eixo longo paraesternal direito de quatro câmaras no fim da sístole, antes da abertura mitral. A consulta adulta usa `median_iqr`, sem min/max e sem cores; exige confirmação própria `AE_diametro_metodo=2d_eixo_longo_fim_sistole`. O provedor adulto omite esta chave em contexto juvenil, preservando o RI pediátrico. Não há dados separados de LAD mínimo; não derivá-los da FSAE agregada.

Se o mesmo par de diâmetros recebe confirmação de LAD em 2D e de FSAE em modo M, a comparação de FSAE é bloqueada por conflito de técnicas. FSAE isolada, sem par de diâmetros que determine sua origem, pode conservar a confirmação própria de modo M. Origens numéricas malformadas não podem liberar consultas após conversão de unidade ou derivação.

### Gunther-Harrington et al. 2021 — LAD pediátrico

DOI https://doi.org/10.1177/1098612X20946461 ; primária https://pmc.ncbi.nlm.nih.gov/articles/PMC10812212/ . Cache `sources/kittens2021.xml`, `/tmp/fortcordis-feline-references/supplement1-reference-intervals.json` e suplementos originais no mesmo diretório temporário.

Tabela suplementar 1: LAD **RI 0,65–1,14cm = 6,5–11,4mm**. Não confundir com extremos observados 0,64–1,25cm ou IC90 dos limites. São 88 gatos domésticos de pelo curto saudáveis, 6–16 semanas, sem sedação. Peso mediano1,3kg (IIQ0,98–1,5), sem extremos publicados: domínio não inventado.

Diâmetro máximo do AE em 2D, eixo longo paraesternal direito quatro câmaras, fim da sístole antes da abertura mitral. Mapear exclusivamente a `AE_diametro_max`, com confirmação própria de vista/fase e protocolo pediátrico; independente da técnica do VE. Novo 19º intervalo. Não mapear a AE eixo curto, diâmetro mínimo ou Ao_nivel_AP. Tabela2 alométrica permanece excluída por inconsistências já documentadas.

## Domínio diastólico adicional confirmado

Kiatsilapanan e Surachetpong2020, DOI https://doi.org/10.1186/s12917-020-02557-3 , texto integral https://link.springer.com/article/10.1186/s12917-020-02557-3 , seção Methods/Cats: idade **>1ano**, peso **2–6kg**, sem sedação; nenhum máximo etário especificado. TDI pulsado lateral, ondas fundidas excluídas, média3ciclos. Domínio comunicado ao agente responsável pelos gates existentes; não implementado pelo módulo suplementar.

## Lacunas sem limites novos

- Schober2017 https://doi.org/10.1292/jvms.17-0250 , PMC5709549:150gatos, três vistas,3meses–16anos,7%sedados. Promissor para dimensões2D diastólicas/LAD; não suporta todas as dimensões sistólicas/FS2D. Tabela3 contém dispersões de valores previstos que não são RI individuais; limite LAD bruto possui discrepância aritmética. Peso sem extremos completos. Exige auditoria antes de fórmulas.
- VanHoek2021 https://doi.org/10.1177/1098612X20943684 :24fêmeas acompanhadas6–24meses; medianas/extremos, não RI contínuo. Não interpolar idades.
- Rauch2020 https://doi.org/10.1186/s12917-020-02473-6 , PMC7391821: volumes **atriais**, não ventriculares Teichholz. Incompatível com VDF/VSF atuais.
- Kochie2021 https://doi.org/10.1111/jvim.15976 , PMC7848333: estudo de pimobendan/sedação e pequenos grupos próprios. Não adotar normalidade geral; Machado tem comparador mais diretamente alinhado à função atrial.
- DomanjkoPetric2012 https://doi.org/10.1016/j.jvc.2012.04.004 :53gatos saudáveis não sedados. Valores de saídas já citados no PDF são extremos observados, não RI. Texto integral/tabelas não reconciliados nesta rodada; não implementar números novos.
- Fluxo de aurícula: fonte Schober/Maerz2005 tem controles, mas integral ainda não obtido. A fonte Schober2006 DOI10.1111/j.1939-1676.2006.tb02831.x atualmente citada é contexto patológico/risco trombótico, não RI geral. Não converter risco em normalidade.
- TAPSE2023 https://doi.org/10.30466/vrf.2022.548794.3387 , PMC10278901:n10, média/SEM e domínio de peso divergente entre seções. Não preferir à descrição auditada de Spalla.

## Implementação local delegada

- Funções TS `felineSupplementalReferences(measurements,species,context={age,weightKg})` / Python `feline_supplemental_references(measurements,species,*,age=None,weight_kg=None)` compatíveis com EchoDiastolicReference, sem min/max.
- `TAPSE_metodo=felino_modo_m_anatomico_apical`.
- `MAPSE_metodo=felino_modo_m_anatomico_apical_lateral|felino_modo_m_anatomico_apical_septal`.
- `AE_funcao_metodo=felino_modo_m_eixo_curto|felino_2d_eixo_longo`.
- LAD exige `AE_diametro_metodo=2d_eixo_longo_fim_sistole` e protocolo pediátrico existente.
- Dados malformados não criam entrada; falta de população/método deixa comparador neutro sem bibliografia aplicada. Dados originais preservados.
- Validação delegada: **52 testes frontend e 72 backend** (incluindo 41 regressões PDF, 10 novos testes PDF e 21 testes felinos), ESLint focado e compilação Python aprovados; git diff --check limpo. Novos testes verificam população/método, ausência de RI para estatísticas descritivas, unidades ambíguas, entradas malformadas, técnicas atriais conflitantes, ausência de fonte não aplicada e distinção entre raiz aórtica e Ao_nivel_AP. Revisão independente revalidou a proteção de técnica atrial e não encontrou outro bloqueador nos módulos felinos. Testes amplos registrados pela tarefa principal. Nenhuma publicação é comprovada por esta nota.

Inspeção visual: sete PDFs sintéticos (13 páginas), renderizados com Poppler e inspecionados, sem cortes, sobreposição ou assinatura isolada. As páginas adicionais dos testes antigos contêm a nova bibliografia ou imagens. Evidências locais ignoradas em `output/echo-reference-coverage-20261128/pdf-validation/`, com README e PNGs. Nenhum laudo real alterado.
