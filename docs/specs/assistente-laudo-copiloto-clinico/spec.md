# Spec — Copiloto clínico do laudo

Data: 2026-10-02, adaptado em 2026-12-23 e corrigido em 2026-12-26
Status: implementado e desligado por padrão

## Contrato de interface

RF-001. Mostrar Copiloto clínico como componente independente do ditado no editor
de ecocardiograma novo/editar. Não iniciar microfone, criar paciente/laudo, salvar
rascunho nem navegar para outra URL ao analisar.

RF-002. Enviar retrato dos textos efetivos, conclusão, descrição legada, história,
observações, frequência/ritmo/condições do exame, espécie/raça/idade/peso/data e
medidas com proveniência de unidade e vista. Não enviar cabeçalho identificável,
nome do paciente/tutor, telefone, clínica ou IDs. Textos livres passam pela
minimização existente; isso reduz exposição, mas não garante anonimização completa.

RF-003. `GET /ai/echo-sessions/clinical-review/config` informa habilitação e intervalo.
`POST /ai/echo-sessions/clinical-review` aceita schema estrito, `request_id`, contexto
clínico, campos reais e `search_literature`. Não modifica tabelas de laudos/pacientes.
Espécie desconhecida, retrato vazio, propriedade extra ou medida desconhecida são
rejeitados antes de uma chamada paga.

RF-004. Flag `AI_ECHO_COPILOT_ENABLED=false` por padrão, independente do ditado.
O deploy de Stage a define como `true` para homologação; o de produção não a define.
Somente admin pode revisar. Requer provedor/modelo/chave já configurados no servidor,
sem precisar de modelo de transcrição. Chaves nunca chegam ao frontend/logs.

RF-005. Observação precisa ser ativada a cada montagem. Debounce de 2,5s e intervalo
mínimo de 45s, retratos idênticos suprimidos. Cancelar/ignorar respostas antigas em
alteração, pausa ou desmontagem. A ausência de resposta não bloqueia edição/salvamento.
Abortar o navegador não garante cancelamento de uma chamada já iniciada no servidor.

RF-006. `AI_ECHO_COPILOT_DAILY_LIMIT` (100 tentativas/dia UTC) e intervalo mínimo
configurável nunca inferior a 45s. Reservar tentativa em auditoria antes do provedor,
com lock de linha do usuário no PostgreSQL para serializar múltiplos workers.
Falhas contam para orçamento; chamadas pendentes aguardam timeout + margem.
429 deve informar espera e preservar o editor.

## Interpretação e evidência

RF-016. Protocolos de aquisição e estado das ondas confirmados pelo examinador acompanham
o retrato. Se a avaliação de HP canina revisada indica probabilidade alta e a conclusão ou
a descrição a nega, um alerta fixo aparece sem depender do modelo.

RF-007. Saída estruturada limita a 12 achados: alerta/correção/frase/conclusão,
prioridade, campo-alvo, texto proposto, evidências literais do rascunho e referências.
Não usar confiança numérica do modelo como probabilidade diagnóstica.

RF-008. O servidor reaproveita a referência por espécie/peso e a canonização de
unidades existente, preserva vista e técnica e exclui medidas com unidade ambígua.
Sem referência, explicitar indisponibilidade, não inventar faixa. Usa as mesmas travas
do assistente de voz: só faixas publicadas e compatíveis com espécie, peso, idade e
método entram no prompt. Medida presente mas sem método, protocolo ou domínio
confirmado é declarada como não utilizada, nunca tratada como ausente. A avaliação de
HP revisada pelo veterinário é mantida como está, sem recálculo pelo modelo. Nenhum novo limiar
diagnóstico é introduzido nesta entrega. Valores negativos/percentuais acima de100
e unidades ambíguas geram alertas determinísticos e bloqueiam propostas aplicáveis.

RF-009. O prompt separa achado declarado de inferência, proíbe prescrição, assinatura
e autorização anestésica. Proíbe diagnosticar congestão/estágio C apenas por eco,
quantificar IM por Vmax isolada, aplicar matriz de HP canina a gatos ou atribuir CMH
primária sem avaliar contexto/causas secundárias. Estas instruções reduzem risco,
mas não constituem prova automática de correção clínica.

RF-010. Catálogo científico versionado, separado por espécie/tema, inclui título,
DOI/URL, ano, desenho, resumo em paráfrase, limites e data da checagem bibliográfica.
Base inicial: consensos ACVIM MMVD canina2019, cardiomiopatias felinas2020, HP
canina2020, EPIC2016 e estudo de métodos/vistas felinos2026. Não considerar o documento
inteiro como evidência alta nem ensaio terapêutico como prova de qualquer limiar.

RF-011. Vincular sugestão somente a IDs existentes, tema e espécie aplicáveis. A
origem do paciente precisa corresponder aos campos do retrato: mesmo número e campos
textuais integrais, preservando negações/qualificadores, sem provar achado apenas por
raça/idade/espécie. Só diferenças de formato são toleradas (vírgula decimal, zeros,
unidade correta, caixa, acento, espaço, pontuação final) e o painel mostra sempre o valor
do rascunho, não o escrito pelo modelo. Também podem ser citados o conteúdo real da
avaliação de HP, protocolos, medidas excluídas e campos ou vista vazios; estes nunca sustentam texto. A proposta exige origem pertinente ao campo-alvo;
ritmo/FC/condição de aquisição isolados não autorizam normalizar uma estrutura vazia.
Referências inexistentes, incompatíveis ou dados de origem inventados descartam a
sugestão. O painel informa quantas foram descartadas, o campo e o motivo, sem repetir a
afirmação rejeitada; a auditoria guarda só o código e o caminho técnico. Proposta sem
fonte vira alerta sem texto aplicável. Essa validação não verifica integralmente a implicação semântica do artigo.
A síntese exibida é determinística (contagem e ressalva), não replica diagnóstico
livre do modelo que poderia reintroduzir cartões descartados.

RF-012. Pesquisa externa é explícita na revisão manual; observação nunca a ativa.
Europe PMC/PubMed recebe somente espécie e temas de uma lista fixa, sem termos livres
do usuário. Timeout10s, sem redirects/retries, cache24h por espécie/temas (máximo256),
retorno máximo5 fontes MED com identificador e espécie verificáveis em metadados.
Seleção prioriza tipos de publicação pertinentes, não promete revisão sistemática.
Resumo/metadados externos não são promovidos automaticamente a evidência curada;
fonte externa sozinha não libera texto para aplicar. Indisponibilidade é explícita
e mantém catálogo local. Fontes externas/instruções embutidas são dados não confiáveis.

## Aplicação e rastreabilidade

RF-013. Mostrar antes/depois, permitir edição da proposta e aplicar somente um campo
por ação explícita. Nunca substituir medidas nem preselecionar propostas. Se o laudo
usa descrição legada, só a conclusão pode receber patch; não ativar o preset normal.
Na edição, se a descrição oficial salva diverge do conteúdo estruturado, vale a mesma
regra: aplicar um aspecto substituiria a descrição inteira. Diferença apenas de
espaçamento não conta como divergência. Durante emissão, atualização, troca de sessão
ou rascunho bloqueado, nenhuma proposta é aplicada.
Mudança de qualquer dado invalida a aplicabilidade da revisão anterior imediatamente.

RF-014. Resposta inclui ID da revisão, hash HMAC do retrato, horário e versões do
prompt/catálogo. Auditoria guarda usuário, IDs de fontes, contagem, status/erro seguro
e tokens, não o retrato ou texto gerado. A aplicação nesta fase é local ao formulário;
não há auditoria persistente individual de aceite antes de salvar o laudo normalmente.

RF-015. OpenAI recebe apenas contexto minimizado, com `store=False`, timeout e sem
retry automático; não há treinamento/memória automática ou alegação de retenção zero.

## Critérios de aceitação

- CA-001: acesso admin/flag e validação estrita antes do provedor.
- CA-002: unidades/métodos preservados; dados legados inativos não viram achados.
- CA-003: rejeitar origem inventada, fonte inexistente e extrapolação de espécie/tema.
- CA-004: consulta externa sem dados do caso; falha recuperável; ranking não é certeza.
- CA-005: aplicação individual, revisão obsoleta bloqueada, editor manual preservado.
- CA-006: limites duráveis de chamadas, auditoria sem conteúdo clínico e erros seguros.
- CA-007: testes unitários, regressão do ditado, TypeScript/ESLint e build local.
- CA-008: desligado por padrão; sem a flag, o painel não aparece e a rota recusa a revisão.
- CA-009: referências por idade e método, com medidas não confirmadas declaradas.
- CA-011: diferença só de formato não descarta sugestão; dado inventado descarta e é avisado.
- CA-012: métodos e ondas fundidas chegam ao modelo; HP alta negada no texto gera alerta fixo.
- CA-010: nos dois editores, aplicar um campo preserva os demais e a descrição oficial.

A homologação clínica com casos sintéticos e o provedor real é condição para ligar a
flag, não para integrar o código desligado; o roteiro está no `plan.md`.

## Referências verificadas na consulta direcionada

- [ACVIM MMVD2019](https://pmc.ncbi.nlm.nih.gov/articles/PMC6524084/)
- [ACVIM cardiomiopatias felinas2020](https://pmc.ncbi.nlm.nih.gov/articles/PMC7255676/)
- [ACVIM HP canina2020](https://pmc.ncbi.nlm.nih.gov/articles/PMC7097566/)
- [EPIC2016](https://pubmed.ncbi.nlm.nih.gov/27678080/)
- [Vistas e métodos de espessura ventricular em gatos2026](https://academic.oup.com/jvim/article/40/2/aalag062/8644150)
- [Europe PMC REST](https://europepmc.org/RestfulWebService)
- [Responses API](https://developers.openai.com/api/docs/guides/migrate-to-responses)
