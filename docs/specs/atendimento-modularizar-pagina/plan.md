# Plano

1. Script com o compilador do TypeScript: pega as declarações de topo entre o
   primeiro tipo (`Triagem`) e `export default function AtendimentoPage`,
   classifica cada uma (tipo → `tipos.ts`; constante em MAIÚSCULAS que não é
   função → `constantes.ts`; o resto → `utilitarios.ts`), calcula os imports de
   cada arquivo a partir dos símbolos usados e exporta só o que é usado fora
   do próprio arquivo.
2. Na página, importar dos três arquivos o que ela usa, reexportar os três
   tipos públicos e remover os imports que ficaram sem uso.
3. Verificação: comparação textual das declarações movidas com o original,
   `tsc`, lint, Vitest completo e `next build`.
4. Stage: abrir um atendimento existente depois do merge (AM-05), só com
   leituras, e comparar com a versão anterior.

## Dependências entre os arquivos

`tipos.ts` não importa nada da tela. `constantes.ts` importa só tipos.
`utilitarios.ts` importa de `constantes.ts` e `tipos.ts`. Não há ciclo.

## Rollback

Só organização de arquivos no frontend, sem migração nem API. Basta reverter o
merge.

## Próximas etapas (fora desta entrega)

- Agrupar estado e handlers por assunto em hooks: rascunho e autosave, exames
  e anexos, prescrição, documentos, histórico do paciente.
