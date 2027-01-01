// Tipos da pagina da agenda. Antes ficavam em page.tsx.

import type { AgendaStatus } from "@/lib/agenda-shared-actions";

export interface Agendamento {
  id: number;
  paciente_id?: number | null;
  tutor_id?: number | null;
  clinica_id?: number | null;
  servico_id?: number | null;
  origem_atendimento?: "clinica_parceira" | "domiciliar" | string | null;
  paciente: string | null;
  tutor: string | null;
  clinica: string | null;
  servico: string | null;
  inicio: string;
  fim: string | null;
  status: string;
  reserva_expira_em?: string | null;
  observacoes: string | null;
  telefone: string | null;
  data: string;
  hora: string;
}

export interface LaudoVinculado {
  id: number;
  status: string;
  titulo: string;
  tipo: string;
}

export type LaudosVinculadosPorAgendamento = Record<number, Record<string, LaudoVinculado>>;

export interface OrdemServicoResumo {
  id: number;
  agendamento_id: number;
  numero_os: string;
  status: string;
  valor_servico: number;
  desconto: number;
  valor_final: number;
}

export interface ClinicaEndereco {
  id: number;
  nome?: string | null;
  endereco?: string | null;
  numero?: string | null;
  bairro?: string | null;
  cidade?: string | null;
  estado?: string | null;
  cep?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  endereco_normalizado?: string | null;
}

export type TutorEndereco = ClinicaEndereco;

export interface FiltroOption {
  id: number;
  nome: string;
}

export interface PagamentoRecebimentoItem {
  id: string;
  forma_codigo: string;
  valor: string;
}

export interface ResumoFinanceiroAgenda {
  data_inicio: string;
  data_fim: string;
  qtd_realizados: number;
  qtd_agendados: number;
  valor_realizado: number;
  valor_agendado: number;
}

export interface ToastRealtimeData {
  texto: string;
  classe: string;
  agendamentoId?: number;
}

export interface CarregarAgendamentosOptions {
  includeRelated?: boolean;
  includeResumo?: boolean;
}

export interface AgendaListaStatusDia {
  data: string;
  tipo: "fechada" | "janela-especial";
  inicio: string;
  fim: string;
  motivo: string;
}

export type StatusType = AgendaStatus;
export type ModoVisualizacao = "lista" | "panoramica-dia" | "panoramica-semana";

export interface ReservaPrazoEstado {
  minutosRestantes: number;
  label: string;
  emAlerta: boolean;
  critico: boolean;
  vencido: boolean;
}
