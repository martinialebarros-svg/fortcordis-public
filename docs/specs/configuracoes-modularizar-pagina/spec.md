# Especificação

## Estrutura resultante

| Arquivo | Conteúdo |
| --- | --- |
| `frontend/app/configuracoes/tipos.ts` | As 16 interfaces que ficavam no topo de `page.tsx`, exportadas, com os imports de tipo de `@/lib/agenda-config` e `@/lib/agenda-route-rules` de que precisam. |
| `frontend/app/configuracoes/utilitarios.ts` | As 9 constantes e funções auxiliares sem estado (opções de notificação por área, tipos válidos, prioridade alta padrão, perfis prontos de notificação e as duas funções que normalizam os tipos escolhidos), exportadas. |
| `frontend/app/configuracoes/page.tsx` | Importa dos dois arquivos o que usa; os imports de antes e o corpo do componente ficam iguais. |

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| CF-01 | Cada declaração movida é cópia literal da original; a única diferença é a palavra `export`. Dentro de cada arquivo novo, as declarações seguem a ordem original. O corpo do componente e os imports de antes são idênticos. |
| CF-02 | `tsc --noEmit` e `eslint --max-warnings=0` passam, sem nome novo sem uso e sem caminho absoluto de máquina. |
| CF-03 | A suíte Vitest passa inteira, sem teste alterado. |
| CF-04 | `next build` conclui e gera `/configuracoes`. |
| CF-05 | Em Stage, depois do merge, as abas da página de configurações (só leitura) aparecem como antes, incluindo as opções e os perfis de notificação nas preferências do usuário. |
