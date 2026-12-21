# Plano

1. Cobrir o defeito com o editor real nas páginas de criação e edição, usando paciente e catálogo fictícios.
2. Introduzir painel compartilhado que monta ao abrir pela primeira vez e permanece montado, oculto por `hidden`, nas demais abas.
3. Verificar regressões de seleção, conclusão, rascunho e isolamento; executar testes pertinentes, lint, tipos e guardrail SDD.

Rollback: reverter o painel e os dois pontos de integração. Sem migração ou alteração de dados.

4. Publicação autorizada em 21/12/2026: integrar somente estes dez arquivos por PR para stage, aguardar CI e deploy completos e verificar bundles e saúde instalados. A promoção para main deve respeitar o escopo validado e preservar as funcionalidades paralelas ainda em homologação; não usar exceção para pendências alheias.
