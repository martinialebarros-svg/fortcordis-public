# Verificação

Base: `stage` em `ab1ab78`. Linhas depois da mudança:

- `page.tsx`: de 3.445 para 2.957;
- componentes novos, com imports e tipos das props:
  - `ModalConfirmarExclusao.tsx`: 55;
  - `ModalReabilitarReserva.tsx`: 135;
  - `ModalTipoHorario.tsx`: 92;
  - `ModalReceberPagamento.tsx`: 416;
  - `ModalOSGerada.tsx`: 61.

| Critério | Status | Evidência |
| --- | --- | --- |
| AJ-01 | aprovado | Um script compara, sem o recuo, o bloco de cada janela no componente novo com as linhas originais: as 5 são iguais. Em `page.tsx`, o diff só troca os blocos pelos componentes e tira 6 imports que só as janelas usavam: `descricaoFormaPagamentoConfig`, `calcularPrazoReabilitacao`, `BaixaCredito`, `ajustarPagamentoSugerido`, `Sun` e `Moon`. |
| AJ-02 | aprovado | `npx tsc --noEmit -p .` passa. `npx eslint app/agenda/page.tsx app/agenda/componentes --max-warnings=0` passa. |
| AJ-03 | aprovado | `npx vitest run`, a suíte completa do frontend: 194 arquivos e 3.331 testes aprovados, o mesmo número da `stage`. `npm run build` passa. Nenhum teste foi alterado. |
| AJ-04 | aprovado | Subi localmente, com `next start`, um build da `stage` e um da mudança. Os dois usam a API do Stage por um repassador que só deixa passar `GET`, e o navegador também bloqueia chamadas à API que não sejam de leitura. O relógio ficou fixo. No roteiro da etapa 1, o texto das 6 telas é igual e as imagens das 5 primeiras são iguais pixel a pixel. A sexta tem a mesma diferença de 3×9 pixels do ícone de lápis já registrada na etapa 1. Depois, abri cada janela pelo seu botão: exclusão (dia 24/12/2026), tipo de horário (14/12/2026), recebimento de uma OS pendente (07/07/2026) e reabilitação de uma reserva expirada (20/07/2026). O texto e as imagens das 4 janelas são iguais nas duas versões. A janela de OS gerada só abre depois de gerar uma OS, o que grava dados, e por isso fica coberta por AJ-01 e AJ-02. |
| AJ-05 | aprovado | O PR #299 foi mergeado na `stage` em `71ca1fe`. O deploy no Stage terminou com sucesso, com `quality-gate` aprovado, `release=71ca1fee`, canário aprovado e nenhuma migração pendente. Depois do deploy, gerei dois builds locais: o da `stage` já mergeada (`71ca1fe`) e o de antes do merge (`ab1ab78`). Percorri os dois em sequência, como em AT-04, com os dados do Stage e só com leituras. O roteiro da etapa 1 tem o mesmo texto nas 6 telas e as mesmas imagens nas 5 primeiras; a sexta tem a mesma diferença de 3×9 pixels do ícone de lápis. As 4 janelas, abertas pelo botão, têm o mesmo texto e as mesmas imagens. |
