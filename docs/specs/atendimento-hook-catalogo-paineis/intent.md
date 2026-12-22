# Intenção

Décima segunda etapa da divisão de `frontend/app/atendimento/page.tsx`. A
etapa 11 separou os anexos. Esta separa o **catálogo de exames e os painéis
de exames**: carregar os painéis personalizados, criar, editar e excluir
painéis, adicionar, editar e remover exames do catálogo, e aplicar um painel na
solicitação de exames.

## Por que agora

É o penúltimo bloco grande da página: cerca de 240 linhas contínuas que
dependem só do formulário, das mensagens, da confirmação, dos estados do
catálogo e dos painéis e de duas funções de exames.

## Fora do escopo

- Qualquer mudança de comportamento, texto, layout ou chamada à API.
- Os estados do catálogo, dos painéis e do formulário de painel continuam na
  página, porque também são lidos pela renderização e ao abrir e trocar de
  atendimento. A busca e o filtro do catálogo (`catalogoExamesFuse`,
  `examesCatalogoFiltrados`) e `buildExamFromCatalog` também ficam.
- Liberação no portal, impressão da solicitação, rascunho e autosave.

## Risco

Baixo. O código é movido literalmente, num trecho contínuo. O hook recebe 21
parâmetros e é chamado logo depois de `useExamesFormularioAtendimento`, que
entrega `mergeExamesNoFormulario`.
