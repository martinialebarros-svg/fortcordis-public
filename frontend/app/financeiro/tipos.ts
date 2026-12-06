// Tipos compartilhados pela tela do Financeiro.

export interface Transacao {
  id: number;
  tipo: "entrada" | "saida";
  categoria: string;
  descricao: string;
  valor: number;
  valor_final: number;
  desconto: number;
  status: string;
  forma_pagamento: string;
  data_transacao: string;
  data_vencimento: string;
  paciente_nome?: string;
  parcelas?: number;
  parcela_atual?: number;
}

export interface OrdemServico {
  id: number;
  numero_os: string;
  agendamento_id?: number | null;
  laudo_id?: number | null;
  paciente_id?: number | null;
  clinica_id?: number | null;
  responsavel_pagamento_tipo?: "clinica" | "veterinario" | string | null;
  responsavel_pagamento_id?: number | null;
  responsavel_pagamento_nome?: string | null;
  servico_id?: number | null;
  origem_atendimento?: "clinica_parceira" | "domiciliar" | string | null;
  paciente: string;
  tutor_id?: number | null;
  tutor?: string;
  tutor_telefone?: string | null;
  tutor_whatsapp?: string | null;
  tutor_email?: string | null;
  clinica: string;
  clinica_telefone?: string | null;
  clinica_email?: string | null;
  destinatario_tipo?: "clinica" | "tutor" | string | null;
  destinatario_nome?: string | null;
  destinatario_telefone?: string | null;
  destinatario_email?: string | null;
  servico: string;
  data_atendimento: string;
  tipo_horario: string;
  valor_servico: number;
  desconto: number;
  valor_final: number;
  valor_recebido?: number;
  valor_em_aberto?: number;
  recebimento_parcial?: boolean;
  status: string;
  observacoes?: string | null;
  created_at: string;
}

export interface PagamentoRecebimentoItem {
  id: string;
  forma_codigo: string;
  valor: string;
}

export interface ClinicaOption {
  id: number;
  nome: string;
  telefone?: string | null;
  email?: string | null;
}

export interface BandeiraCartaoOption {
  id: number;
  nome: string;
  codigo: string;
  ativo: boolean;
}

export interface ServicoOption {
  id: number;
  nome: string;
}

export interface Resumo {
  entradas: number;
  saidas: number;
  saldo: number;
  a_receber: number;
  a_pagar: number;
  pendente_entrada: number;
  pendente_saida: number;
  taxas_pagamento: number;
  creditos_gerados: number;
}

export interface ContatoDestinatario {
  chave: string;
  tipo_destinatario: "clinica" | "tutor" | "veterinario";
  nome_destinatario: string;
  telefone_destinatario: string;
  email_destinatario: string;
  clinica_id?: number | null;
  tutor_id?: number | null;
}

export interface GrupoCobrancaDestinatario extends ContatoDestinatario {
  total_pendente: number;
  quantidade_os: number;
  quantidade_total: number;
  ordens: OrdemServico[];
}

export interface CompartilhamentoReciboState {
  canal: "whatsapp" | "email";
  ids: number[];
  agrupar: boolean;
  mensagem: string;
  assunto: string;
  telefone: string;
  email: string;
}

export interface PreviewReciboState {
  ids: number[];
  agrupar: boolean;
  titulo: string;
  filename: string;
  url: string;
  blob: Blob;
}
