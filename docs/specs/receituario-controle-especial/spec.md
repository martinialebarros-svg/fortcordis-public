# Especificação

## Contexto

A busca em receitas, documentos, templates e geração de PDF não encontrou Receituário de Controle Especial. A receita comum continua sendo o documento padrão. O novo PDF é um tipo adicional da mesma prescrição.

O formulário reúne os campos obrigatórios da Portaria SVS/MS nº 344/1998 (arts. 52 e 55), da RDC Anvisa nº 471/2021 (arts. 6º, 7º, 9º e 10), da Resolução CFMV nº 1.321/2020 (art. 3º), da Resolução CFMV nº 1.318/2020 (art. 2º, VI), da Resolução CFMV nº 1.138/2016 (art. 8º, III), da IN MAPA nº 26/2009 (art. 21), da IN SDA/MAPA nº 35/2017 (Anexo II, revogada) e da Portaria MAPA nº 837/2025 (arts. 3º, 5º e 7º e Anexo II). A notificação oficial do MAPA para produto industrializado controlado continua sendo emitida no sistema do MAPA; este PDF não a substitui.

## Requisitos

- RF-001 — No atendimento, a área de saída da prescrição oferece o botão **Receituário especial**, ao lado de **Baixar PDF**.
- RF-002 — O PDF reutiliza paciente, tutor, itens e posologia da receita selecionada (do dia ou complementar).
- RF-003 — Cada via traz identificação do emitente (nome, CRMV/UF, cadastro MAPA, estabelecimento, CNPJ, registro, endereço, telefone, e-mail, cidade/UF), do animal (nome, espécie, raça, sexo, idade, peso, pelagem, porte, microchip, sinais) e do tutor (nome, CPF, endereço, telefone). Campo ausente no cadastro sai como linha em branco rotulada.
- RF-004 — O bloco de prescrição é texto corrido, como a receita de controle especial em uso: via em destaque (`USO ORAL`), item numerado com medicamento e concentração, linha em branco para a quantidade, posologia por extenso, advertências, quantidade por extenso, período de carência e uso contínuo. Sem quantidade no sistema, a linha fica em branco para preenchimento. A forma farmacêutica entra quando não repete a concentração.
- RF-005 — O PDF inclui data, assinatura e identificação do veterinário já usadas na receita comum. A imagem da assinatura usa o mesmo limite da receita comum: até 50 mm de largura e 25 mm de altura, com proporção preservada. O fundo branco da imagem é removido, para a assinatura assentar no azul-claro da via sem um retângulo de colagem.
- RF-006 — Há blocos **Identificação do comprador** (nome, RG, CPF/CNPJ, endereço, cidade, UF, CEP, telefone) e **Identificação do fornecedor** (assinatura, data, quantidade aviada, lote), em branco.
- RF-007 — O PDF contém as duas vias: **1ª via – Retenção da Farmácia ou Drogaria** e **2ª via – Orientação ao Paciente/Tutor**, cada uma em página A4.
- RF-008 — Os dados do emitente vêm do usuário autenticado, do CRMV em configurações do usuário e dos dados da empresa em configurações do sistema.
- RF-009 — A geração segue as mesmas regras da receita comum: atendimento salvo, itens válidos, posologia preenchida quando em texto corrido, e revisão de preset quando exigida. A primeira emissão marca a receita como emitida.
- RF-010 — Os endpoints e o PDF da receita comum permanecem iguais.
- RF-011 — O PDF traz a nota de validade: 10 dias para antimicrobiano de uso humano (RDC 471/2021), 30 dias para Receita de Controle Especial (Portaria 344/1998) e 30 ou 180 dias para controle especial MAPA.
- RF-012 — As rotas novas entram no contrato público do pacote `atendimento`: os handlers `gerar_pdf_receituario_controle_especial` e `gerar_pdf_receituario_controle_especial_por_id` ficam exportados, e a ordem registrada fica imediatamente depois das rotas de PDF da receita comum.

## Critérios de aceitação

| ID | Contrato verificável |
| --- | --- |
| CA-001 | O PDF de controle especial contém as duas vias, os blocos de comprador e fornecedor, e os dados de paciente, tutor e itens da receita. |
| CA-002 | Tutor sem endereço gera linha de endereço em branco; quantidade e quantidade por extenso saem em branco para preenchimento manual. |
| CA-003 | Emitente usa nome do usuário, CRMV do usuário e endereço/telefone/cidade/UF da empresa. |
| CA-004 | Assinatura em imagem, quando cadastrada, aparece no PDF, no mesmo limite de 50 mm × 25 mm da receita comum. O fundo branco da imagem fica transparente. |
| CA-011 | A prescrição sai em texto corrido: via, medicamento, posologia por extenso e advertências, sem os rótulos de formulário. Cada via continua em uma página A4. |
| CA-005 | Receita complementar gera o PDF da receita selecionada, sem misturar itens da receita do dia. |
| CA-006 | O PDF da receita comum continua com o título e o conteúdo anteriores. |
| CA-007 | Sem itens, a geração devolve 404, como a receita comum. |
| CA-008 | Na UI, o botão **Receituário especial** fica na saída da prescrição e dispara o download do novo PDF. |
| CA-009 | O PDF contém a nota de validade de 10 dias da RDC 471/2021 e os demais prazos aplicáveis. |
| CA-010 | `test_contrato_pacotes_agenda_atendimento.py` encontra os dois handlers no pacote público e a ordem das rotas de controle especial logo após o PDF da receita comum. |
