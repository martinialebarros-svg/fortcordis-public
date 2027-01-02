# Verificação

Base: `stage` em `7f84a11`. Linhas depois da mudança:

- `page.tsx`: de 2.957 para 2.088.
- Componentes novos (as contagens incluem os imports e os tipos das props):
  - `CabecalhoAgenda.tsx`: 58;
  - `CardsResumoAgenda.tsx`: 49;
  - `ResumoFinanceiroAdmin.tsx`: 87;
  - `AvisoReservasEmAlerta.tsx`: 96;
  - `FiltrosAgenda.tsx`: 346;
  - `ListaAgendamentos.tsx`: 454;
  - `PanoramicaAgenda.tsx`: 218.

| Critério | Status | Evidência |
| --- | --- | --- |
| AB-01 | aprovado | Um script compara o bloco de cada componente novo com as linhas originais, sem o recuo, e os 7 são iguais. Em `page.tsx`, o diff só troca os blocos pelos componentes e tira os imports que só esses blocos usavam: `Fragment`, `EquipeAgendamento`, sete funções e constantes de `@/lib` e dezenove ícones. Um único tipo de prop foi escrito à mão: `carregarAgendamentos: (opcoes?: CarregarAgendamentosOptions) => Promise<void>`. O tipo gerado automaticamente repetia a desestruturação do parâmetro, e o TypeScript não aceita isso dentro de um tipo. |
| AB-02 | aprovado | `npx tsc --noEmit -p . --incremental false` passa. Esta etapa passou a rodar sem o cache incremental, porque ele tinha escondido o erro do tipo citado em AB-01. `npx eslint app/agenda/page.tsx app/agenda/componentes --max-warnings=0` passa. |
| AB-03 | aprovado | `npx vitest run`, a suíte completa do frontend, dá o mesmo resultado nos dois lados: 195 arquivos e 3.333 testes aprovados na `stage` e com a mudança. `npm run build` passa. Nenhum teste foi alterado. |
| AB-04 | aprovado | Subi localmente, com `next start`, um build da `stage` e um da mudança. Os dois usam a API do Stage por um repassador que só deixa passar `GET`, e o navegador também bloqueia as chamadas à API que não sejam de leitura. O relógio ficou fixo. No roteiro da etapa 1, as 6 telas têm o mesmo texto e são iguais pixel a pixel, inclusive a dos parâmetros inválidos, que não quebra mais desde o #296. No roteiro da etapa 2, as janelas de exclusão, tipo de horário, recebimento e reabilitação de reserva abrem pelos botões da lista, que agora ficam em `ListaAgendamentos`. Elas têm o mesmo texto e as mesmas imagens nas duas versões. |
| AB-05 | pendente | Será conferido depois do merge e do deploy no Stage. |
