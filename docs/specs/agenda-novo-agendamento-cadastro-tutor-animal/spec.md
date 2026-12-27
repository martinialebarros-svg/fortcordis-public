# Especificação

## Estrutura resultante

- **`useAcoesCadastroTutorAnimal(entrada)`:**
  - recebe um objeto com os 27 nomes que as quatro funções usavam: estados e
    setters da janela, `fortinho`, os refs do endereço do tutor,
    `preencherModalTutor` e `carregarPanoramaTutor`;
  - devolve `abrirModalTutor`, `abrirModalAnimal`, `salvarNovoTutor` e
    `salvarNovoAnimal`.
- **Na janela:** a chamada do hook substitui as quatro funções, no mesmo
  lugar.
- **Imports da janela:** ela deixa de importar o que só essas funções usavam
  (`patientAgePayload`, `chaveOperacaoTutor`, `concluirOperacaoTutor` e
  `resumoEnderecoTutor`).

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| AT-01 | As quatro funções aparecem uma vez no hook, com o texto original, e não estão mais na janela. Fora isso, a janela só muda nos imports e na chamada do hook. |
| AT-02 | `tsc --noEmit` e `eslint --max-warnings=0` passam, sem nome novo sem uso e sem caminho absoluto de máquina. |
| AT-03 | A suíte Vitest passa inteira, sem teste alterado. |
| AT-04 | `next build` conclui e gera `/agenda`. |
| AT-05 | Com a API do Stage, só leitura, a janela de novo agendamento aparece igual na versão anterior e nesta, e o cadastro rápido se comporta igual nas duas. Isso inclui abrir o cadastro vazio e o de um tutor existente, os avisos de nome em branco, criar o tutor e o animal e o erro ao salvar. |
