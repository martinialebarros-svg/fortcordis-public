# Plano de entrega

1. Acrescentar o gerador de PDF do Receituário de Controle Especial, lendo a prescrição, o contexto clínico e os dados de emitente já existentes.
2. Expor rotas novas ao lado das rotas de PDF da receita comum, sem alterar o contrato legado.
3. Incluir o botão na saída da prescrição e o download autenticado, reusando a validação e o salvamento prévio da receita.
4. Cobrir o PDF, as rotas e o botão com testes. Reversão: remover rotas, botão e gerador; a receita comum não depende deles.
5. Exportar os handlers no pacote `atendimento` e atualizar o contrato de ordem das rotas, para o quality-gate do deploy no Stage.
6. Ampliar a assinatura ao tamanho da receita comum e compactar o bloco de prescrição, mantendo os campos obrigatórios e as duas vias em A4.
7. Trocar o bloco de prescrição por texto corrido, no formato da receita de controle especial em uso, e remover o fundo branco da assinatura para ela não aparecer como colagem sobre o azul-claro.
