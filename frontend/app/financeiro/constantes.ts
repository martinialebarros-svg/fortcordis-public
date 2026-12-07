// Listas e modelos de mensagem fixos usados pela tela do Financeiro.

export const CATEGORIAS_TRANSACAO = [
  { id: "consulta", nome: "Consulta" },
  { id: "exame", nome: "Exame" },
  { id: "cirurgia", nome: "Cirurgia" },
  { id: "medicamento", nome: "Medicamento" },
  { id: "banho_tosa", nome: "Banho e Tosa" },
  { id: "produto", nome: "Produto" },
  { id: "salario", nome: "Salario" },
  { id: "aluguel", nome: "Aluguel" },
  { id: "fornecedor", nome: "Fornecedor" },
  { id: "imposto", nome: "Imposto" },
  { id: "manutencao", nome: "Manutencao" },
  { id: "marketing", nome: "Marketing" },
  { id: "outros", nome: "Outros" },
];

export const MODELO_MENSAGEM_COBRANCA_PADRAO = [
  "Ola, {{destinatario}}.",
  "Segue resumo das ordens de servico pendentes ate {{data}}:",
  "",
  "{{lista_os}}",
  "",
  "Total pendente: {{total_pendente}}.",
  "Favor confirmar a previsao de pagamento. Obrigado!",
].join("\n");

export const MODELO_MENSAGEM_RECIBO_INDIVIDUAL_PADRAO = [
  "Ola, segue o recibo da OS {{os_numero}}.",
  "Paciente: {{paciente}}.",
  "Destinatario: {{destinatario}}.",
  "Valor recebido: {{valor_recebido}}.",
  "Data de emissao: {{data}}.",
  "",
  "PDF em anexo.",
].join("\n");

export const MODELO_MENSAGEM_RECIBO_AGRUPADO_PADRAO = [
  "Ola, segue o recibo consolidado das ordens de servico recebidas.",
  "Destinatario: {{destinatario}}.",
  "Quantidade de OS: {{quantidade_os}}.",
  "Total recebido: {{total_recebido}}.",
  "Data de emissao: {{data}}.",
  "",
  "{{lista_os}}",
  "",
  "PDF em anexo.",
].join("\n");

export const PLACEHOLDERS_MENSAGEM_COBRANCA = [
  { label: "Destinatario", valor: "{{destinatario}}" },
  { label: "Data", valor: "{{data}}" },
  { label: "Lista OS", valor: "{{lista_os}}" },
  { label: "Total pendente", valor: "{{total_pendente}}" },
];

export const PLACEHOLDERS_MENSAGEM_RECIBO = [
  { label: "Destinatario", valor: "{{destinatario}}" },
  { label: "Data", valor: "{{data}}" },
  { label: "OS", valor: "{{os_numero}}" },
  { label: "Paciente", valor: "{{paciente}}" },
  { label: "Valor", valor: "{{valor_recebido}}" },
  { label: "Total", valor: "{{total_recebido}}" },
  { label: "Qtd. OS", valor: "{{quantidade_os}}" },
  { label: "Lista OS", valor: "{{lista_os}}" },
];
