# Especificação

- RF-001: nascimento ativo preenchido que não produz idade deve apresentar orientação acessível: data válida ou ano de quatro dígitos; idade declarada deve ser preenchida em Idade informada, com exemplo de unidade.
- RF-002: comparação canina/felina sem idade interpretável pela política existente deve mostrar aviso no topo, inclusive durante carregamento e sem catálogo. Não afirmar bloqueio de todas as referências.
- RF-003: aviso oferece retorno à aba Paciente nas telas de novo laudo e edição, sem salvar ou mudar medidas/demografia automaticamente.
- RF-004: nascimento `10` continua sem idade resolvida; correção explícita para idade `10 anos` remove o aviso e permite a comparação quando os demais requisitos são atendidos. Nascimento anterior é preservado como alternativa; idade ambígua permanece bloqueada e idade juvenil respeita os critérios anteriores.
- RF-005: não alterar resolvers, catálogo, limites, unidades, PDF, contratos de API nem critérios clínicos.
- RF-006: após a promoção isolada, restaurar em Stage o conteúdo das frentes paralelas inventariadas, preservando o aviso de idade e as evidências SDD. Essa restauração não publica o código paralelo em produção.

| Critério | Resultado esperado |
| --- | --- |
| CA-001 | Nascimento parcial é sinalizado e nunca convertido automaticamente em idade |
| CA-002 | Aviso e retorno à aba Paciente, inclusive ausência de referência/carregamento |
| CA-003 | Correção explícita reabilita faixa elegível sem alterar medidas; faixa retirada se idade volta a ser ambígua |
| CA-004 | Regressões de população, tipos, lint, build e guardrail SDD aprovados |
