# Verificação

Base: `stage` em `73b8491`. A página passou de 8.990 para 7.699 linhas. Os
arquivos novos têm 536 (`tipos.ts`), 151 (`constantes.ts`) e 715
(`utilitarios.ts`) linhas.

| Critério | Status | Evidência |
| --- | --- | --- |
| AM-01 | aprovado localmente | Script compara as 1.284 linhas de código do trecho original (sem os comentários de seção) com as dos três arquivos novos, tirando só o `export ` inicial: os dois conjuntos de linhas são idênticos. |
| AM-02 | aprovado localmente | `npx tsc --noEmit -p .` e `npx eslint app/atendimento --max-warnings=0` saem com código 0. |
| AM-03 | aprovado localmente | `npx vitest run --maxWorkers=2`: 181 arquivos e 3.253 testes aprovados. `app/atendimento` e `lib/atendimento*`: 28 arquivos e 271 testes. Sem o ajuste em `atendimento-pendencias.test.tsx`, o arquivo não carregava, porque o trecho que ele lê de `page.tsx` tinha mudado de lugar. |
| AM-04 | aprovado localmente | `next build` concluído, `/atendimento` gerado. |
| AM-05 | aprovado com dados de Stage | Merge em `stage` (PR #136, `11e736e`). `Deploy to Stage (VPS)` run `50028687212` aprovado, com canário em `release=11e736e7`. Builds de `73b8491` (antes) e `11e736e` (depois) rodando localmente contra a API do Stage, com um repassador que só deixa passar GET e o navegador bloqueando qualquer outro método. Atendimentos 17 (Concluído) e 22 (Triagem) abertos nas duas versões; em cada um, as abas Consulta, Exames, Prescrição e Documentos e as Bibliotecas clínicas. Nenhum erro de JavaScript; a única requisição barrada foi a telemetria `POST /observability/frontend-performance`, nas duas versões. Ver "Comparação visual". |

## Comparação visual (AM-05)

São 10 capturas por atendimento: tela inicial, as quatro abas na janela e
rolada inteira, e as Bibliotecas.

- Atendimento 17: 9 de 10 capturas idênticas pixel a pixel. Na décima, um
  quadrado de 16×16 px difere: é o ícone giratório de "Gerar PDF" em outro
  quadro da animação.
- Atendimento 22: ao abrir, a página às vezes rola sozinha até o editor de
  consulta, conforme a ordem em que os dados chegam. Em 7 aberturas de cada
  versão, a rolagem aconteceu 3 vezes na anterior e 4 na nova. O comportamento
  já existia e não depende desta mudança. Comparando aberturas com a mesma
  rolagem, nas duas situações, 9 de 10 capturas são idênticas pixel a pixel, e
  a décima difere só no mesmo ícone giratório.

As capturas não foram commitadas: mostram dados de pacientes do Stage, e o
repositório é público.
