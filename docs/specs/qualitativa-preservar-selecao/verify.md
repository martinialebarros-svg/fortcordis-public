# Verificação

| Critério | Estado | Evidência |
| --- | --- | --- |
| CA-01 | aprovado localmente | `echo-qualitative-tab-persistence.test.tsx`: duas idas e voltas por página preservam modo, IDs, textos, duas conclusões, formato e revisão manual. Catálogo carregado uma única vez. |
| CA-02 | aprovado localmente | Frase 3 selecionada permanece selecionada depois de seu texto ser editado para coincidir com a frase 1; a edição do laudo salvo inclui preset com frase 1. |
| CA-03 | aprovado localmente | Seis testes nas páginas reais cobrem carregamento tardio, controles ocultos, portal fechado ao trocar de aba, seleção vazia, bloqueio do rascunho desatualizado e nova sessão após desmontagem do formulário. |
| CA-04 | aprovado localmente | Navegação preserva conclusão oficial e não chama aplicação de preset ou mutações do catálogo; 101 testes focados de composição, páginas, rascunhos e persistência aprovados. |

## Evidências de 18/12/2026

- Antes da correção, as quatro regressões iniciais falharam ao retornar de Imagens: `aria-pressed` do modo compositor voltava a `false`. Após a correção, as seis regressões finais passaram.
- Testes focados: cinco arquivos, 101 testes aprovados, com páginas e editor reais, APIs e dados fictícios.
- Suíte completa Vitest: 182 arquivos e 3.257 testes aprovados em 77 segundos. Avisos não bloqueantes de Browserslist e navegação entre documentos não implementada pelo jsdom.
- `npm run lint`, `tsc --noEmit`, `npm run build`, `node --test` (23 testes), `git diff --check` e `evaluate_guardrail` com os arquivos novos: aprovados.
- Build apresenta somente aviso preexistente de base Browserslist desatualizada.
- Verificação de interface por jsdom. Não realizada homologação visual em Safari autenticado; nenhum paciente, laudo ou catálogo real foi modificado.

## Limite

A correção mantém o estado durante navegação interna no formulário montado. Não adiciona persistência das seleções transitórias após recarregar/fechar a página; a recuperação de textos pelo rascunho existente permanece inalterada.

Base local: `origin/stage` `1464fcb`. O fetch falhou por resolução DNS de github.com nesta sessão; nenhuma publicação executada.

## Preparação de publicação — 21/12/2026

Snapshot remoto de Stage: `31ae55b191357a585e1b1fab5f5c3e542a14500b`. Sem acesso DNS pelo shell, o commit e todos os blobs/trees foram obtidos pela conexão GitHub, importados e conferidos pelos respectivos IDs Git antes de criar a worktree de release. Cherry-pick aplicado preservando as alterações recentes de laudo novo (estruturado ativo por padrão).

A comparação remota com produção identificou 41 caminhos de outras funcionalidades, incluindo equipe cirúrgica com checklist de homologação em aberto. Sua validação não faz parte desta correção e não será marcada como concluída por esta entrega.

Revalidação sobre o snapshot atual de Stage: 185 arquivos / 3.266 testes Vitest aprovados; lint, tipos e build de produção aprovados. Mantidos os avisos não bloqueantes de Browserslist/jsdom. Diff e guardrail SDD aprovados.
