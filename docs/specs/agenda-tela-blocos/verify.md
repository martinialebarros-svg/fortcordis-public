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
| AB-05 | aprovado | O PR #305 foi mergeado na `stage` em `bdf96ce`. O deploy no Stage terminou com sucesso: `quality-gate` aprovado, `release=bdf96ce5`, canário aprovado e nenhuma migração pendente. Depois do deploy, gerei dois builds locais: o da `stage` já mergeada (`bdf96ce`) e o de antes do merge (`7f84a11`). Percorri os dois em sequência, como em AB-04, com os dados do Stage e só com leituras. As 6 telas do roteiro da etapa 1 têm o mesmo texto e são iguais pixel a pixel. As 4 janelas, abertas pelos botões da lista, também têm o mesmo texto e as mesmas imagens. |
