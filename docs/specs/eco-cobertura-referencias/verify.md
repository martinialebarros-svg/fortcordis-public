# Verificação

Implementação em 28–29/11/2026, worktree `echo-feline-release`, branch `codex/echo-reference-coverage`, base Stage `9d8340e1804f44a7c32328a85b431e18cbbd6f87`. Evidências locais ignoradas pelo Git em `output/echo-reference-coverage-20261128/`.

| ID | Status | Evidência |
| --- | --- | --- |
| CA-001 | aprovado local | [Matriz](coverage.md): 63 campos, lacunas e fontes específicas; nenhum preenchimento indiscriminado de intervalos |
| CA-002 | aprovado local | [Felinos](literature-feline.md) e [cães](literature-canine.md): tabelas primárias, estatística, população e método; revisão independente sem bloqueador restante |
| CA-003 | aprovado local | Resolvers TS/Python: limites inclusivos/exclusivos de idade/peso, idade ambígua/ausente, crescimento, senescência e fontes sem extremos etários; preservação da rota pediátrica |
| CA-004 | aprovado local | Roundtrip e invalidação dos novos métodos; troca de paciente/contexto; catálogo bruto preservado; origem inválida e aquisição atrial conflitante bloqueiam consulta |
| CA-005 | aprovado local | Comparação/prévia/PDF com mesmas fontes; médias/IIQ neutros; Cornell com classificação sem arredondar e exibição coerente perto dos limites |
| CA-006 | aprovado local | Suítes completas frontend/backend, lint, tipos, build, QA visual e revisão independente aprovados |
| CA-007 | aprovado local | 69 caminhos do candidato isolado, 40 caminhos paralelos inventariados; árvore de produção usa main mais patch próprio; integração completa preservada para restauração; preflight remoto sem filas e identidade confirmada |

## Validação

- Frontend completo: **176 arquivos / 3.227 testes Vitest e 23 testes Node aprovados**. ESLint e `tsc --noEmit` aprovados. Build Next aprovado, sem alterar dependências do projeto.
- Backend completo: **2.832 testes aprovados, 146 skips condicionais**, zero falhas/erros, em 123,845 s. Ambiente com `FORTCORDIS_PROCESS_ROLE=api`, SQLite temporário em arquivo e dependências declaradas; `backend-full-ci-final.log`.
- Telas sintéticas com componentes/CSS reais: Chrome em 1440, 390 e 320 px; **17 capturas** sem overflow. Cornell 1,854 vermelho, 1,266 azul, extremos 1,85 e 1,27 verdes. Sem chamadas externas nem gravações clínicas. `visual/visual-results.json` e `visual/visual-review.md`.
- PDFs sintéticos: **7 documentos / 13 páginas** renderizados e inspecionados; sem cortes/sobreposição, assinatura junto ao conteúdo e páginas adicionais com conteúdo bibliográfico/imagens. `pdf-validation/README.md`.
- Canário sintético local dos módulos instaláveis: 19 referências pediátricas, novos comparadores, fontes, bloqueios e 99 verificações e geração de seis PDFs em memória, sem banco nem chamadas de modelo.
- Revisão independente corrigiu conflito entre LAD 2D e FSAE M derivada do mesmo par. Regressões impedem que origem malformada vire consulta válida após conversão de unidade.

## Ocorrências resolvidas durante a validação

A primeira suíte identificou fixtures antigas sem idade/população e expectativas que liberavam referências adultas em idade desconhecida. Foram atualizadas apenas as coortes aplicáveis, com regressões explícitas para manter bloqueios. A validação numérica foi ajustada para aceitar decimais legítimos como `.5` sem aceitar hexadecimal ou separadores de milhar não confirmados. A primeira execução backend também encontrou `imageio-ffmpeg` ausente no ambiente local; foi instalada a versão 0.6.0 já declarada no projeto. Isso não altera requirements nem runtime remoto.

## Execução operacional posterior

Publicação já autorizada pelo usuário. O preflight em 29/11 confirmou produção `23ce0465748d1cdb46425de4e0d3ed398dcb8545` e Stage `9d8340e1804f44a7c32328a85b431e18cbbd6f87`, serviços ativos e filas sem trabalho. A conclusão exige PR de feature para Stage, homologação, promoção direta Stage → main com merge commit e restauração dos trabalhos paralelos em Stage. Cada etapa terá checks terminais, SHA instalado, canário autenticado do deploy, smoke de domínios/bundles e comparação de preservação de runtime.

A aprovação local não é evidência de publicação. Os SHAs, PRs, runs e verificações finais serão registrados na evidência externa de release e no Obsidian. Não houve edição de laudo real, migração nem escrita no catálogo de referências. O QA visual local não representa navegação completa em sessão autenticada de produção.

## Isolamento do candidato

O candidato de produção contém somente os 69 caminhos desta entrega sobre `main`; o snapshot integrado preserva 40 caminhos paralelos de Stage. Três conflitos textuais foram conciliados mantendo as implementações já publicadas de normalização de espécie. O typecheck identificou uma quarta dependência de símbolo em hunk aplicado sem conflito (`isCanineEchoSpecies`); a nova chamada foi expressa pela normalização de espécie já presente em produção, sem alterar o resultado clínico. O candidato é revalidado após essa conciliação.

Validação do candidato isolado: **172 arquivos / 3.144 testes Vitest e 23 Node**, **221 testes clínicos backend e 981 subtestes**; guards SDD e promoção aprovados. A suíte do snapshot integrado inclui testes paralelos que não integram esta promoção.

## Ampliação canina de 29/12/2026

Worktree `eco-referencias-medidas/fortcordis-public`, branch `codex/eco-referencias-medidas`, base Stage atualizada em 30/12 para `1de7ad36cfc322540cecb306ad43a0d30bed1c59`. A atualização de base continha apenas documentação do Assistente IA. Os números, técnicas, domínios e limites de aplicação constam da [revisão de literatura canina](literature-canine.md#ampliação-de-29122026).

| Requisito | Evidência local |
| --- | --- |
| RF-008 | Comparação, prévia e PDF sintético cobrem o diâmetro máximo do AE em mm, as duas referências de aorta por raça e os volumes de Serres/Romito com suas unidades. Cobertos idade e peso fora da coorte, troca de raça, unidade ambígua, técnica 2D e invalidação ao editar ou importar medidas. |
| RF-009 | A tabela de paridade TS/Python cobre as cinco coortes de Schober, idade/peso ausentes e fusão. PDF sintético confirma P10–P90 do TRIV por ECG e consulta de E/TRIV somente com o traçado simultâneo e ondas separadas. |
| RF-010 | Seletores, paridade, prévia e PDF cobrem os protocolos teciduais de Maltês, Whippet e Buldogue Francês. O cadastro da raça e a confirmação do exame são avaliados juntos. A ausência ou troca de raça bloqueia a fonte, assim como aquisição, população e fusão incompatíveis. |

- Frontend completo: 193 arquivos, 3.326 testes Vitest, 23 testes Node, ESLint e build Next aprovados.
- Backend completo: 3.055 testes aprovados, 216 skips condicionais e 2.984 subtestes. Após a atualização da base, a bateria focada passou com 50 testes e 928 subtestes.
- Inspeção de quatro PDFs sintéticos, oito páginas, com aorta em Cavalier e em Pug, volumes indexados e absolutos, TRIV por ECG e consulta dos cortes ROC. Verificados textos, unidades, bibliografia e encaixe nas tabelas.
- Guardrail SDD e `git diff --check` aprovados localmente.

A homologação em Stage e a publicação ficam para o fluxo protegido de release. Os critérios operacionais permanecem os mesmos.
