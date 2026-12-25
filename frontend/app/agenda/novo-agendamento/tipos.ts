// Tipos da janela de novo agendamento. Antes ficavam em NovoAgendamentoModal.tsx.


import type { PatientAgeValue } from "@/lib/paciente-idade";
import type { PedidoAgenda } from "@/lib/whatsapp-pedido-agenda";
import type {
  AgendaExcecaoConfig,
  AgendaFeriadoConfig,
  AgendaSemanalConfig,
} from "@/lib/agenda-config";
import type { ReservaManualDestinatario } from "@/lib/agenda-reserva-manual";
import type { AgendaWhatsAppTemplateKey } from "@/lib/agenda-whatsapp-templates";


export interface NovoAgendamentoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (
    agendamentoCriado?: { data?: string | null },
    opcoes?: { manterModalAberto?: boolean }
  ) => void | Promise<void>;
  agendamento?: any;
  pedidoWhatsApp?: PedidoAgenda | null;
  defaultDate?: string;
  defaultTime?: string;
  agendaSemanal: AgendaSemanalConfig;
  agendaFeriados: AgendaFeriadoConfig[];
  agendaExcecoes: AgendaExcecaoConfig[];
  intervaloSlotMinutos?: number;
  isAdmin?: boolean;
}

export interface SugestaoHorarioVizinho {
  agendamento_id: number;
  clinica_id?: number | null;
  tutor_id?: number | null;
  tipo?: OrigemAtendimento;
  clinica: string;
  inicio?: string;
  fim?: string;
  duracao_deslocamento_min: number;
  folga_min: number | null;
  margem_min: number | null;
  fonte: string;
}

export interface SugestaoHorarioItem {
  inicio: string;
  fim: string;
  score: number;
  risco: number;
  tempo_deslocamento_total_min: number;
  tempo_deslocamento_base_min?: number | null;
  fonte_deslocamento_base?: string | null;
  inicio_minimo_primeira_saida?: string | null;
  origem_primeira_saida?: "base_operacional" | null;
  ociosidade_min: number;
  destino_operacional?: string;
  destino_operacional_tipo?: OrigemAtendimento;
  anterior: SugestaoHorarioVizinho | null;
  proximo: SugestaoHorarioVizinho | null;
}

export interface SugestoesHorarioResponse {
  ok: boolean;
  data: string;
  clinica_id?: number | null;
  tutor_id?: number | null;
  origem_atendimento?: OrigemAtendimento;
  destino_operacional?: string;
  duracao_minutos: number;
  perfil_deslocamento: string;
  intervalo_minutos?: number;
  motivo?: string;
  itens_ignorados_janela?: number;
  total_encontrados: number;
  items: SugestaoHorarioItem[];
}

export interface ValidacaoOfertaResponse {
  ok: boolean;
  valido: boolean;
  codigo?: string;
  mensagem?: string;
  inicio_minimo_primeira_saida?: string | null;
}

export type AssistenteDecisao = "pendente" | "aceito" | "sem_opcao";

export type EtapaWizardNovo = {
  id: "preparo" | "ofertas" | "desfecho";
  titulo: string;
  descricao: string;
};

export interface ConflitoDeslocamentoDetail {
  codigo?: string;
  mensagem?: string;
  duracao_min?: number;
  folga_min?: number;
  confirmavel?: boolean;
  desvio_insercao_min?: number;
  limite_desvio_min?: number;
}

export interface ReservaExpiradaDetail {
  codigo?: string;
  mensagem?: string;
  confirmavel?: boolean;
  reservas_expiradas?: Array<{
    id: number;
    clinica?: string | null;
    paciente?: string | null;
    tutor?: string | null;
    inicio?: string | null;
    fim?: string | null;
    reserva_expira_em?: string | null;
  }>;
}

export interface SugestaoProximidadeResponse {
  ok: boolean;
  sugerir: boolean;
  mensagem: string;
  clinica_id?: number | null;
  tutor_id?: number | null;
  origem_atendimento?: OrigemAtendimento;
  destino_operacional?: string;
  limite_minutos?: number;
  acima_do_limite?: boolean;
  politica_oferta?: {
    data_contato?: string;
    datas_preferenciais?: string[];
    distante_base?: boolean;
    baixa_frequencia?: boolean;
    ancora_d2?: boolean;
  };
  item?: {
    agendamento_id: number;
    clinica_id?: number | null;
    tutor_id?: number | null;
    clinica: string;
    clinica_destino?: string;
    destino_operacional?: string;
    destino_operacional_tipo?: OrigemAtendimento;
    clinica_anterior?: string | null;
    clinica_posterior?: string | null;
    ha_agendamento_anterior?: boolean;
    ha_agendamento_posterior?: boolean;
    data?: string | null;
    inicio?: string | null;
    fim?: string | null;
    duracao_deslocamento_min: number;
    tempo_deslocamento_total_min?: number;
    duracao_deslocamento_anterior_min?: number;
    duracao_deslocamento_proximo_min?: number;
    fonte_deslocamento?: string;
    status?: string;
    data_preferencial?: boolean;
  } | null;
}

export interface AssistenteOfertaResponse {
  ok: boolean;
  clinica_id?: number | null;
  tutor_id?: number | null;
  origem_atendimento?: OrigemAtendimento;
  data_referencia: string;
  data_contato?: string;
  data_base: string;
  origem_data_automatica: "manual" | "proximidade" | "politica" | "progressao_dias";
  politica_oferta?: SugestaoProximidadeResponse["politica_oferta"];
  sugestao_proximidade?: SugestaoProximidadeResponse | null;
  panorama_ofertas?: SugestoesHorarioResponse | null;
  mensagem_panorama?: string;
}

export interface TutorOption {
  identificacao_pendente?: boolean;
  origem_cadastro?: string | null;
  id: number;
  nome: string;
  telefone?: string | null;
  whatsapp?: string | null;
  email?: string | null;
  cidade?: string | null;
  endereco_resumo?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  georreferenciado?: boolean;
  pets?: Array<{ id: number; nome: string }>;
  total_pets?: number;
}

export interface PacienteOption {
  id: number;
  nome: string;
  tutor_id?: number | null;
  tutor?: string;
  especie?: string;
  raca?: string;
}

export interface ClinicaOption {
  id: number;
  nome: string;
  telefone?: string | null;
  whatsapps?: string[] | null;
  endereco?: string | null;
  numero?: string | null;
  complemento?: string | null;
  bairro?: string | null;
  cidade?: string | null;
  estado?: string | null;
  cep?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}

export interface SearchableSelectOption {
  value: string;
  label: string;
  description?: string;
  searchText?: string;
}

export interface SearchableSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SearchableSelectOption[];
  placeholder: string;
  searchPlaceholder: string;
  emptyText: string;
  selectionHint?: string;
  clearLabel?: string;
  disabled?: boolean;
  showSelectedDescription?: boolean;
  onSearchChange?: (value: string) => void;
  isSearching?: boolean;
  searchingText?: string;
  searchError?: string;
}

export type OrigemAtendimento = "clinica_parceira" | "domiciliar";

export interface FormDataAgenda {
  origem_atendimento: OrigemAtendimento;
  tutor_id: string;
  paciente_id: string;
  clinica_id: string;
  clinica_nova_nome: string;
  clinica_nova_razao_social: string;
  clinica_nova_tabela_preco_id: string;
  servico_id: string;
  data: string;
  hora: string;
  marcar_como_reserva: boolean;
  reserva_destinatario_manual: ReservaManualDestinatario;
  reserva_prazo_horas: string;
  reserva_prazo_confirmacao: string;
  observacoes: string;
}

export interface MensagemAgendaPosCriacao {
  agendamentoId: number | null;
  tipo: "reserva" | "agendamento";
  destinatarioTipo: ReservaManualDestinatario;
  destinatarioId: string;
  destinatarioNome: string;
  telefones: string[];
  telefoneSugerido: string;
  prazoLabel?: string;
  pacienteNome: string;
  servicoNome: string;
  dataLabel: string;
  horaLabel: string;
  modeloSugerido: AgendaWhatsAppTemplateKey;
}

export interface NovoTutorForm {
  identificacao_pendente: boolean;
  origem_cadastro: string;
  identificacao_observacoes: string;
  id?: string;
  nome: string;
  telefone: string;
  whatsapp: string;
  email: string;
  cpf: string;
  cep: string;
  endereco: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  estado: string;
  latitude: number | null;
  longitude: number | null;
  place_id: string;
  endereco_normalizado: string;
}

export interface NovoAnimalForm extends PatientAgeValue {
  tutor_id: string;
  nome: string;
  especie: string;
  raca: string;
  sexo: string;
  peso_kg: string;
  data_nascimento: string;
  microchip: string;
  observacoes: string;
}

export interface TutorPanoramaPet {
  id: number;
  nome: string;
  especie?: string | null;
  raca?: string | null;
  sexo?: string | null;
  ativo?: string | number | boolean | null;
}

export interface TutorPanoramaData {
  tutor: {
    identificacao_pendente?: boolean;
    origem_cadastro?: string | null;
    identificacao_observacoes?: string | null;
    id: number;
    nome: string;
    telefone?: string | null;
    whatsapp?: string | null;
    email?: string | null;
    cpf?: string | null;
    cep?: string | null;
    endereco?: string | null;
    numero?: string | null;
    complemento?: string | null;
    bairro?: string | null;
    cidade?: string | null;
    estado?: string | null;
    latitude?: number | null;
    longitude?: number | null;
    place_id?: string | null;
    endereco_normalizado?: string | null;
    georreferenciado?: boolean;
  };
  pets: TutorPanoramaPet[];
  resumo?: {
    total_pets?: number;
    pets_ativos?: number;
    endereco_preenchido?: boolean;
    georreferenciado?: boolean;
  };
}
