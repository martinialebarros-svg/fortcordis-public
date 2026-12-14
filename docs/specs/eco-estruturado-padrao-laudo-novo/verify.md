# Verificação — laudo novo já usa o estruturado

| Critério | Status | Evidência |
| --- | --- | --- |
| CA-001 | aprovado localmente | `echo-draft-new-page.test.tsx`: "laudo novo já nasce com o estruturado marcado…" confere `usar_no_laudo: true` no rascunho salvo. A restauração de rascunho (`setEcocardiogramaEstruturado(snapshot…)`) não foi alterada. |
| CA-002 | aprovado localmente | Mesmo teste: com estruturado vazio, o `confirm` de salvamento traz "análise qualitativa ainda não foi aplicada". |
| CA-003 | aprovado localmente | Mesmo teste: `POST /laudos` com `ecocardiograma_estruturado: null`. |
| CA-004 | aprovado por revisão | Diff só toca `laudos/novo/page.tsx`; `criarEcocardiogramaEstruturadoInicial` e o editor de edição ficam iguais. |
| Stage | aprovado em Stage | 13/12/2026: `/laudos/novo` aberto com o código de `stage` `935d5df` e a API e os dados do Stage. Aba Qualitativa com "Usar o estruturado para preencher o laudo oficial." já marcada; a conferência final, com o estruturado vazio, lista "Análise estruturada não aplicada". Detalhes em "Conferência em Stage". |

## Verificações executadas

Base: `origin/stage` `8e20235`.

- `vitest run app/laudos`: 36 arquivos e 601 testes aprovados.
- `tsc --noEmit`: aprovado.
- `npm run lint` (`--max-warnings=0`): aprovado.

## Conferência em Stage

Feita em 13/12/2026, depois do merge do PR #128 em `stage` (`935d5df`). A tela foi o frontend desse commit rodando localmente, com `API_BACKEND_URL` apontando para a API do Stage (`app.stage.fortcordis.com.br`) e o usuário admin do Stage. O navegador não entra direto no domínio porque a sessão deste ambiente é um cabeçalho `Authorization`, e o middleware do Next exige cookie.

- Ao abrir `/laudos/novo` e ir para a aba Qualitativa, a caixa "Usar o estruturado para preencher o laudo oficial." já vinha marcada (CA-001).
- Com o estruturado vazio, a conferência final ("Conferir e ver PDF") listou "Análise estruturada não aplicada", junto com identificação do paciente, conclusão vazia e PDF sem imagens (CA-002).
- Nenhum erro de JavaScript na página.
- Nenhuma escrita: o repassador local só deixava passar escritas em rascunhos do editor, e nenhuma foi feita, porque nenhum campo foi preenchido. Nenhum laudo, paciente ou rascunho foi criado.
