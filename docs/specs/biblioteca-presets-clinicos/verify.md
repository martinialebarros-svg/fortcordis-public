# Verificação

| Critério | Estado | Evidência |
| --- | --- | --- |
| CA-001 | atendido | Chromium a 390 px. Cadastro e publicação de orientação inédita via interface, com uso imediato. Teste de publicação negada ao papel veterinário. |
| CA-002 | atendido | Confirmação de espécie e peso histórico, bloqueio de peso ausente/zero e de espécie incompatível. Furosemida desmarcada no B2. A revisão clínica habilita a aplicação. |
| CA-003 | atendido | Testes de mg/kg/dose, mg/kg/dia, dose fixa, microgramas/kg, volume, frações, intervalo de 30 dias, duração e diferença de dose. Pimobendan de 2,5 mg em cão de 10 kg e anlodipino de 0,625 mg em gatos de 4 kg e 6 kg. |
| CA-004 | atendido | Combinação de versões, itens duplicados bloqueados, reaplicação idempotente e rascunho gravado. A edição de um template preserva a prescrição aplicada. Alterar peso ou apresentação invalida a emissão de uma receita pendente de revisão. Prévia, receita e exames validados com identidade e assinatura fictícias. Preparar PDF para WhatsApp ficou bloqueado sem confirmar o destinatário. |
| CA-005 | atendido | Migrações 118 e 119 executadas duas vezes em SQLite e PostgreSQL 16. A revisão do Endogard acrescenta três apresentações e oito pesos verificados na bula, com testes de cálculo e bloqueio fora da tabela. |
| CA-006 | atendido | Stage autenticado com registros fictícios. Validados administração pela interface, permissão de publicação, dirofilariose, B2, dose fixa felina, PDFs com assinatura de teste, histórico e bloqueio de WhatsApp sem confirmação do destinatário. |

## Evidências de homologação em Stage

- Dirofilariose no Chromium com conta de teste. Para o caso fictício de 15 kg,
  a prévia mostrou meio comprimido de Endogard 30 kg, 6 µg/kg e dois comprimidos
  para dispensar em três doses. A aplicação exigiu revisão, registrou o retorno
  e permitiu emitir o PDF. A preparação para WhatsApp permaneceu bloqueada
  sem confirmação do destinatário.
- B2 pela API autenticada. Em um cão fictício de 10 kg, a prévia calculou
  pimobendan 2,5 mg por administração e 60 doses. A furosemida exigiu confirmação
  e ficou fora da aplicação padrão. Emissão de receita e solicitação de exames
  verificada. Uma nova revisão do modelo preservou o histórico, os itens da
  receita emitida e os exames persistidos.
- Dose fixa felina pela API autenticada. Com uma apresentação sintética,
  a prévia calculou 0,625 mg tanto aos 4 kg quanto aos 6 kg.
- Administração no Chromium em Stage. Uma conta administradora criou, salvou e
  publicou um preset de orientação pela interface. O histórico exibiu a versão
  ativa e a orientação foi aplicada ao atendimento fictício. O veterinário sem
  papel de administrador recebeu HTTP 403 ao tentar publicar.
- Assinatura no Stage. O veterinário sintético cadastrou uma assinatura de
  teste no próprio perfil. Na receita fictícia emitida por essa conta, a
  imagem incorporada ao PDF coincidiu com a imagem de teste.
- O veterinário sintético foi desativado ao fim do ensaio.
- Os atendimentos, pacientes e tutores fictícios foram removidos. As cópias
  dos presets e o medicamento usados no ensaio foram desativados.

## Compatibilidade com Stage

O primeiro deploy encontrou a restrição `NOT NULL` de `medicamentos.updated_at`
durante o seed da migração 118. O workflow reverteu a instalação. O seed passou a
preencher o timestamp e a regressão foi verificada com a mesma restrição em
SQLite e PostgreSQL 16. [Primeira execução em Stage](https://github.com/martinialebarros-svg/fortcordis-public/actions/runs/52956023361)

## Uso

1. Em Atendimento, abra **Aplicar preset**. Para administrar a biblioteca,
   escolha **Administrar presets** com uma conta administradora.
2. Crie as categorias, subcategorias e tags ao editar os metadados do modelo.
   Cadastre as apresentações e regras no medicamento vinculado. Salve o
   rascunho e selecione **Publicar versão salva** após a revisão clínica.
3. Salve a triagem do atendimento, selecione um ou mais presets publicados e
   confirme a espécie. Quando a medição for de outra data, confirme o peso
   exibido. Revise os grupos, as condições e a posologia.
4. Use **Calcular prévia**, confirme a revisão e selecione **Aplicar ao
   rascunho do atendimento**. O botão insere os itens no prontuário.
   A prévia e a emissão dos PDFs seguem as ações existentes de receita e exames.
5. Se o peso ou um campo de um medicamento aplicado mudar após a revisão,
   remova o item do rascunho e reaplique o preset para recalcular e revisar.

## Endogard e homologação

A migração 119 incorpora a bula brasileira 4795-R6 e deixa a nova versão como
rascunho para revisão veterinária. A tabela oficial informa pesos de referência,
então a sugestão automática se limita aos oito pontos publicados. Para os pesos
de 5 kg e 15 kg, a sugestão usa a opção de meio comprimido mostrada na bula.
A prévia mostra a apresentação, a quantidade a dispensar, a dose em
microgramas de ivermectina por kg e a referência de 6 µg/kg. A revisão também
confirma a contraindicação de uso simultâneo com compostos piperazínicos.
[Bula oficial da Virbac](https://br.virbac.com/files/live/sites/virbac-br/files/predefined-files/products/Bula%20Endogar.pdf)

A falha posterior no teste de Gestão vinha de uma data fixa que coincidiu com o
dia da execução. O commit `51090bb` atualizou a data de teste. A verificação de
Gestão e a implantação passaram na execução de Stage do commit `7381f3d`.
[Execução confirmada](https://github.com/martinialebarros-svg/fortcordis-public/actions/runs/53186794595)
