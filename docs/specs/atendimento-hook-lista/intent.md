# Intenção

Sexta etapa da divisão de `frontend/app/atendimento/page.tsx`. As etapas 2 a 5
separaram adendos, documentos clínicos, a biblioteca de frases e a biblioteca
de medicamentos em hooks. Esta etapa separa a **lista lateral de
atendimentos** (painel "Casos recentes"): a lista, a busca, os filtros
(clínica, status, período e documentação incompleta), a paginação e as ações
de carregar, aplicar e limpar filtros.

## Por que a lista agora

Das áreas que restam, é a mais isolada: depende só de `setErro`. Nenhuma outra
parte da página altera o estado dela; as outras só chamam `carregarLista`
depois de salvar, finalizar ou excluir um atendimento.

## Fora do escopo

- Qualquer mudança de comportamento, texto, layout ou chamada à API.
- O filtro rápido de exames (`exameFiltroRapido`) e a lista de medicamentos de
  cardiologia, que só têm "filtro" ou "lista" no nome e pertencem a outras
  áreas.

## Risco

Baixo. O código é movido literalmente; a página desestrutura do hook os mesmos
nomes que usava.
