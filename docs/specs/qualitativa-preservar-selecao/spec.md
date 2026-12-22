# Especificação

- RF-01: manter a instância do painel qualitativo após sua primeira abertura, ocultando-o quando outra aba estiver ativa. Não carregar o catálogo antes da primeira abertura.
- RF-02: preservar modo de preenchimento, seleção explícita por aspecto, seleção múltipla e formato da conclusão, rascunho editado e sua indicação de desatualização.
- RF-03: aplicar o mesmo comportamento nas páginas de criação e edição; o painel inativo não pode aparecer nem oferecer controles acessíveis pelo teclado/leitor de tela.
- RF-04: navegar não deve aplicar conclusão pendente, reaplicar preset nem escrever no catálogo. Os textos oficiais continuam controlados pela página.
- RF-05: o estado retido pertence somente ao formulário montado, sem armazenamento global ou local adicional. Recarregamento/recuperação de rascunhos mantêm o contrato existente.

## Critérios de aceitação

- CA-01: nas duas páginas reais, alterar frase, editar seu texto, compor conclusões e revisar rascunho; visitar Imagens e retornar preserva todo esse trabalho e carrega o catálogo uma única vez.
- CA-02: a frase selecionada permanece associada ao ID original mesmo quando seu texto passa a coincidir com o de outra frase/preset.
- CA-03: painel inicialmente ausente, oculto após troca, seleção vazia e rascunho desatualizado permanecem corretos. Remontar o formulário inicia outra sessão de seleção.
- CA-04: navegação não altera a conclusão oficial nem escreve no banco. Testes existentes de composição, páginas e rascunhos continuam aprovados.
