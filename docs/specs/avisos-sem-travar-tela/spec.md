# Especificação

- Dependência nova: `sonner` (MIT, compatível com React 18).
- `frontend/lib/avisos.ts` expõe `avisar.sucesso` (4 s), `avisar.atencao` (8 s) e
  `avisar.erro` (10 s). As telas usam esse módulo, e não o `sonner` direto.
- `AvisosToaster` é montado uma vez em `DashboardShell`, fora do `DashboardFrame`,
  porque ligar ou desligar o Fortinho remonta o quadro e apagaria os avisos.
- Os avisos ficam no topo e ao centro, um abaixo do outro, com botão de fechar.
- Validação ou bloqueio do navegador usa `atencao`; falha de operação, `erro`.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| AV-01 | Nenhum `alert()` resta em `app/configuracoes`, e os 34 textos são os mesmos. |
| AV-02 | Cada tipo de aviso aparece com o estilo próprio, sem janela do navegador, e pode ser fechado. |
| AV-03 | Dois avisos disparados juntos ficam ambos legíveis, sem um cobrir o outro. |
| AV-04 | No computador e no celular, o aviso cabe na tela e fica acima do conteúdo. O de sucesso some em até 5 s. |
| AV-05 | `tsc`, `eslint`, `next build` e a suíte de testes passam. |
| AV-06 | Em Stage, salvar em Configurações mostra o aviso novo. |
