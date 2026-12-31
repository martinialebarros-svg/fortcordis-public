# Intenção

O caso "hidrata o animal da edicao fora do lote sem apagar observacoes
alteradas", de
`frontend/app/agenda/NovoAgendamentoModal.paciente-busca-remota.test.tsx`,
falhou no Frontend CI da promoção #274 e passou no mesmo commit na execução do
push e num re-run:

```
TestingLibraryElementError: Unable to find an accessible element with the role "button" and name /Maria Souza/
```

O objetivo é tornar o teste estável sem mudar nenhum comportamento da
aplicação.

## Causa

O teste esperava o animal ("Zelda") aparecer e logo depois procurava o botão
do tutor de forma síncrona. No modal, o animal aparece quando
`setPacienteDetalhe` é aplicado, e o tutor só é preenchido por outro
`useEffect`, que roda depois dessa renderização (`tutor_id` e
`tutorSelecionado` vindos de `pacienteDetalhe`). Existe portanto uma
renderização em que o animal já está na tela e o tutor ainda não. Numa
máquina lenta, o `getByRole` caía nessa janela.

## Fora do escopo

- Mudar o modal ou a ordem em que animal e tutor são preenchidos.
- Aumentar timeouts, pular ou desabilitar testes.

## Risco

Baixo: só o arquivo de teste muda.
