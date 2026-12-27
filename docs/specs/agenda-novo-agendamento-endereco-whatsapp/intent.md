# Intenção

Esta é a etapa 5 da divisão de `frontend/app/agenda/NovoAgendamentoModal.tsx`,
que tinha 3.368 linhas depois da etapa 4. Ela continua tirando lógica da
janela, agora em dois hooks:

- `novo-agendamento/useEnderecoTutor.ts`: endereço do novo tutor, com a
  consulta do CEP e o georreferenciamento;
- `novo-agendamento/useEdicaoWhatsappDestinatario.ts`: edição do WhatsApp do
  destinatário (clínica ou tutor) da mensagem da reserva.

## Fora do escopo

- Qualquer mudança de comportamento, texto, layout ou chamada à API.
- Os efeitos que zeram esses estados ao abrir a janela ou ao trocar de
  destinatário. Eles continuam na janela, no mesmo lugar e na mesma ordem.

## Risco

Baixo. O texto de cada estado e de cada função é movido literalmente. Nenhum
dos dois hooks tem efeito (`useEffect`), então a ordem dos efeitos da janela
não muda. O hook do WhatsApp é chamado depois de `clinicaSelecionada` e
`telefoneTutorReservaManual`, que ele recebe. Os efeitos e funções que usam os
setters desse hook só rodam depois da renderização, quando eles já existem.
