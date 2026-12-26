// Tipos da pagina de configuracoes. Antes ficavam em page.tsx.

import type { AgendaExcecaoConfig, AgendaFeriadoConfig, AgendaSemanalConfig } from "@/lib/agenda-config";
import type { AgendaRotaRegrasConfig } from "@/lib/agenda-route-rules";

export interface ConfiguracoesSistema {
  nome_empresa: string;
  endereco: string;
  telefone: string;
  email: string;
  cidade: string;
  estado: string;
  website: string;
  tem_logomarca: boolean;
  tem_assinatura: boolean;
  texto_rodape_laudo: string;
  mostrar_logomarca: boolean;
  mostrar_assinatura: boolean;
  fortinho_habilitado: boolean;
  whatsapp_lembrete_automatico_habilitado: boolean;
  whatsapp_bot_atendimento_habilitado: boolean;
  whatsapp_bot_modo: "off" | "suggest" | "auto";
  agenda_semanal: AgendaSemanalConfig;
  agenda_feriados: AgendaFeriadoConfig[];
  agenda_excecoes: AgendaExcecaoConfig[];
  agenda_rota_regras: AgendaRotaRegrasConfig;
  inscricao_municipal: string;
  inscricao_estadual: string;
  cnae: string;
  regime_tributario: number | null;
  codigo_municipio_servico: string;
}

export interface ConfiguracoesUsuario {
  tema: string;
  idioma: string;
  notificacoes_email: boolean;
  notificacoes_push: boolean;
  notificacoes_push_tipos: string[];
  notificacoes_push_prioridade_alta_tipos: string[];
  notificacoes_push_agrupar: boolean;
  notificacoes_push_lembrete_pendencias: boolean;
  notificacoes_push_lembrete_horas: number;
  notificacoes_push_perfil: string;
  tem_assinatura: boolean;
  crmv: string;
  especialidade: string;
}

export interface PerfilPushPreset {
  perfil: string;
  titulo: string;
  descricao: string;
  tipos: string[];
  alta_prioridade: string[];
  agrupar: boolean;
  lembrete_pendencias: boolean;
  lembrete_horas: number;
}

export interface PapelSistema {
  id: number;
  nome: string;
  descricao?: string | null;
}

export interface UsuarioSistema {
  id: number;
  nome: string;
  email: string;
  ativo: number;
  papeis: string[];
  criado_em?: string | null;
  ultimo_acesso?: string | null;
}

export interface UsuarioForm {
  id: number | null;
  nome: string;
  email: string;
  senha: string;
  ativo: boolean;
  papeis: string[];
}

export interface ModuloPermissao {
  codigo: string;
  nome: string;
}

export interface PermissaoPapel {
  modulo: string;
  visualizar: boolean;
  editar: boolean;
  excluir: boolean;
}

export interface MatrizPermissaoPapel {
  id: number;
  nome: string;
  descricao?: string | null;
  permissoes: PermissaoPapel[];
}

export interface AuditoriaEventoItem {
  id: number;
  created_at?: string | null;
  usuario_id?: number | null;
  usuario_nome?: string | null;
  usuario_email?: string | null;
  modulo: string;
  entidade: string;
  entidade_id?: string | null;
  acao: string;
  descricao?: string | null;
  detalhes?: Record<string, any>;
  ip_origem?: string | null;
  rota?: string | null;
  metodo?: string | null;
}

export interface ClinicaProntidaoItem {
  clinica_id: number;
  clinica_nome: string;
  motivo: "sem_numero" | "numero_invalido" | null;
  valor_cadastrado?: string | null;
  agendamentos_60_dias: number;
}

export interface ClinicaProntidaoWhatsapp {
  janela_dias: number;
  total_clinicas_ativas: number;
  total_prontas: number;
  total_com_problema: number;
  clinicas: ClinicaProntidaoItem[];
}

export interface LatenciaRuntimeGrupo {
  endpoint: string;
  release_id: string;
  request_count: number;
  error_5xx_count: number;
  avg_ms: number | null;
  max_ms: number | null;
  slow_request_count: number;
  p50_ms: number | null;
  p95_ms: number | null;
  p99_ms: number | null;
  database_avg_ms: number | null;
  database_p95_ms: number | null;
  database_query_count_avg: number | null;
  database_query_count_p95: number | null;
  application_avg_ms: number | null;
  application_p95_ms: number | null;
  pool_wait_avg_ms: number | null;
  pool_wait_p95_ms: number | null;
  last_seen_at: string | null;
}

export interface LatenciaRuntimeResumo {
  available: boolean;
  hours: number;
  retention_days: number;
  query_max_samples: number;
  slow_request_threshold_ms: number;
  truncated: boolean;
  groups: LatenciaRuntimeGrupo[];
}

export interface DesempenhoFrontendGrupo {
  route_group: string;
  release_id: string;
  navigation_type: "initial" | "client";
  sample_count: number;
  shell_p50_ms: number | null;
  shell_p95_ms: number | null;
  shell_p99_ms: number | null;
  content_p50_ms: number | null;
  content_p95_ms: number | null;
  content_p99_ms: number | null;
  content_max_ms: number | null;
  slow_content_count: number;
  ready_count: number;
  partial_count: number;
  error_count: number;
  timeout_count: number;
  cancelled_count: number;
  last_seen_at: string | null;
}

export interface DesempenhoFrontendResumo {
  available: boolean;
  hours: number;
  retention_days: number;
  query_max_samples: number;
  slow_content_threshold_ms: number;
  truncated: boolean;
  groups: DesempenhoFrontendGrupo[];
}
