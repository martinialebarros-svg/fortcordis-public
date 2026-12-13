# Especificação — laudo novo já usa o estruturado

- CA-001. Ao abrir `/laudos/novo`, `ecocardiogramaEstruturado.usar_no_laudo`
  é `true`. Rascunho recuperado mantém o valor salvo nele.
- CA-002. Com a caixa marcada mas nenhum aspecto com texto, o aviso de
  salvamento "a análise qualitativa ainda não foi aplicada ao laudo" e o item
  "Análise estruturada não aplicada" da conferência final continuam
  aparecendo. Ou seja, "aplicada" passa a exigir caixa marcada **e** algum
  aspecto com texto.
- CA-003. Estruturado vazio continua fora do payload
  (`ecocardiograma_estruturado: null`), então o laudo usa o bloco legado como
  antes.
- CA-004. O editor de edição e laudos já salvos não mudam.
