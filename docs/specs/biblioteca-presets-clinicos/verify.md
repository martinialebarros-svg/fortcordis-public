# Verificação

| Critério | Estado | Evidência |
| --- | --- | --- |
| CA-001 | atendido | Chromium a 390 px. Cadastro e publicação de orientação inédita via interface, com uso imediato. Teste de publicação negada ao papel veterinário. |
| CA-002 | atendido | Confirmação de espécie e peso histórico, bloqueio de peso ausente/zero e de espécie incompatível. Furosemida desmarcada no B2. A revisão clínica habilita a aplicação. |
| CA-003 | atendido | Testes de mg/kg/dose, mg/kg/dia, dose fixa, microgramas/kg, volume, frações, intervalo de 30 dias, duração e diferença de dose. Pimobendan de 2,5 mg em cão de 10 kg e anlodipino de 0,625 mg em gatos de 4 kg e 6 kg. |
| CA-004 | atendido | Combinação de versões, itens duplicados bloqueados, reaplicação idempotente e rascunho gravado. A edição de um template preserva a prescrição aplicada. Alterar peso ou apresentação invalida a emissão de uma receita pendente de revisão. Prévia, receita e exames validados com identidade e assinatura fictícias. Preparar PDF para WhatsApp ficou bloqueado sem confirmar o destinatário. |
| CA-005 | pendente | Seed executado duas vezes em SQLite e PostgreSQL 16. Cada preset solicitado tem um rascunho. Dois protocolos legados também foram migrados para revisão. A publicação do preset de dirofilariose depende da tabela oficial do Endogard. |
| CA-006 | pendente | Homologação executada localmente com pacientes fictícios. Stage precisa receber a versão e permitir acesso com uma conta sintética. |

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

## Fonte pendente e homologação

A rotina da Virbac foi inacessível nesta execução devido à política de rede.
As três apresentações informadas constam no rascunho como referência editorial.
Para liberar a publicação, cadastre as apresentações, a fonte de bula, as
concentrações e as frações verificadas. Depois, configure a posologia por faixa
na linha do Endogard e revise o conjunto com o veterinário responsável.

Em Stage, repita o fluxo com paciente canino e paciente felino fictícios.
Confirme que apenas usuários autorizados publicam. Exercite um preset recém-criado,
a prévia e os PDFs com a assinatura de teste, o bloqueio antes de confirmar o
destinatário e a persistência dos documentos emitidos antes de editar um modelo.
