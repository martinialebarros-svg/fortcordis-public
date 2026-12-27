# Especificação

## Estrutura resultante

- `useEnderecoTutor(novoTutor, setNovoTutor)` contém:
  - os 3 estados (consultando CEP, georreferenciando, mensagem de status);
  - as 2 referências da consulta de CEP;
  - `consultarCepTutor` e `geocodificarTutorEndereco`.

  Ele é chamado no lugar dos antigos estados.
- `useEdicaoWhatsappDestinatario({ formData, clinicaSelecionada, telefoneTutorReservaManual, fortinho, setClinicas, setTutores, setTutorPanorama })` contém:
  - os 3 estados da edição;
  - as 6 funções: iniciar, cancelar, atualizar, adicionar, remover e salvar.

  Ele é chamado no lugar das antigas funções.
- Os dois hooks devolvem todos os nomes que a janela continua usando.
- A janela deixa de importar `normalizarWhatsappsParaApi` e
  `prepararWhatsappsFormulario`, que agora só o hook usa.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| AE-01 | Cada estado e cada função aparece uma vez no hook novo, com o texto original, e não aparece mais na janela. Fora isso, a janela só muda nos imports e nas duas chamadas de hook. |
| AE-02 | `tsc --noEmit` e `eslint --max-warnings=0` passam, sem nome novo sem uso e sem caminho absoluto de máquina. |
| AE-03 | A suíte Vitest passa inteira, sem teste alterado. |
| AE-04 | `next build` conclui e gera `/agenda`. |
| AE-05 | Com a API do Stage, só leitura, a janela de novo agendamento aparece igual na versão anterior e nesta. O endereço do novo tutor (consulta de CEP, aviso de número faltando, georreferenciamento) e a edição do WhatsApp do destinatário (tutor e clínica, adicionar e remover número, salvar e cancelar) se comportam igual nas duas versões. |
