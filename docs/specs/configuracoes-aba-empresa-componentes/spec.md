# Especificação

## Estrutura resultante

Componentes novos em `frontend/app/configuracoes/componentes/`. Cada um tem
exportação padrão e um tipo de propriedades:

| Arquivo | Bloco da aba Empresa | Propriedades |
| --- | --- | --- |
| `CartaoDadosEmpresa.tsx` | Dados da Empresa | 4 |
| `CartaoDadosFiscais.tsx` | Dados Fiscais (ISS / NFS-e) | 4 |
| `JornadaSemanal.tsx` | Funcionamento da Agenda: horários de cada dia | 3 |
| `JornadaFeriados.tsx` | Funcionamento da Agenda: feriados com agenda fechada | 10 |
| `JornadaExcecoes.tsx` | Funcionamento da Agenda: exceções por data | 14 |
| `JornadaRegrasRota.tsx` | Funcionamento da Agenda: regras de rota e oferta | 13 |
| `CartaoLogomarca.tsx` | Logomarca | 5 |
| `CartaoAssinaturaSistema.tsx` | Assinatura do Sistema | 5 |
| `CartaoFortinho.tsx` | Fortinho | 3 |
| `CartaoLembreteWhatsapp.tsx` | Lembrete automático de consulta (WhatsApp) | 6 |
| `CartaoAtendimentoWhatsapp.tsx` | Atendimento automático (WhatsApp) | 5 |
| `CartaoPainelBot.tsx` | Painel do atendimento automático | 28 |
| `CartaoTextoRodape.tsx` | Texto do Rodapé do Laudo | 2 |

Em `page.tsx`, cada bloco dá lugar ao componente correspondente. Os comentários
que separam os cartões, a condição de exibição da aba e a moldura do cartão de
jornada continuam na página.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| CE-01 | O corpo de cada componente é o texto do bloco original, linha a linha, só com a indentação ajustada. Com os blocos repostos no lugar dos componentes, o corpo da página fica idêntico ao original. Dos imports da página, só saem os nomes que ficaram sem uso. |
| CE-02 | `tsc --noEmit` e `eslint --max-warnings=0` passam, sem nome novo sem uso e sem caminho absoluto de máquina. |
| CE-03 | A suíte Vitest passa inteira, sem teste alterado. |
| CE-04 | `next build` conclui e gera `/configuracoes`. |
| CE-05 | Com a API do Stage, só leitura, a aba Empresa e as demais abas aparecem iguais na versão anterior e nesta. |
