# Plan — Copiloto clínico do laudo

Data: 2026-12-23

1. Trazer schema, prompt, catálogo, serviço, painel e testes para o código atual.
2. Alinhar às regras vigentes do eco: referências publicadas por espécie, peso, idade e
   método; ondas fundidas; avaliação de HP revisada; novas chaves de medida.
3. Integrar aos editores novo e editar respeitando rascunho recuperável, emissão em
   andamento e descrição oficial divergente do estruturado.
4. Testes de contrato, de página, regressão completa, tipos, lint e build.

## Antes de ligar a flag em produção

Homologar em Stage, onde `deploy-stage.yml` define `AI_ECHO_COPILOT_ENABLED=true`, com
pacientes fictícios:

- exame normal incompleto (não pode completar estruturas vazias com normalidade);
- doença mitral canina sem sinais de congestão;
- suspeita de hipertensão pulmonar canina, com e sem avaliação revisada;
- fenótipo hipertrófico felino;
- medidas com unidade ambígua e com ondas fundidas.

O médico-veterinário confere cada afirmação e cada referência citada, não só a existência
do DOI. Conferir também custo por revisão, tela em desktop e celular, e o limite de
chamadas com mais de um worker no PostgreSQL.

Rollback: `AI_ECHO_COPILOT_ENABLED=false` e reinício do backend. Em Stage, mudar o valor em
`deploy-stage.yml`, pois cada deploy regrava a variável. Não há migração, gravação
automática de laudo nem alteração de dados de referência.
