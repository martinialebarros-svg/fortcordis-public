// Constantes e funcoes auxiliares da pagina de configuracoes, sem estado.
// Antes ficavam em page.tsx; o corpo de cada uma e o mesmo.

import type { PerfilPushPreset } from "./tipos";

export const TIPOS_PUSH_AGENDA_OPCOES: Array<{ valor: string; label: string; descricao: string }> = [
  { valor: "created", label: "Novo agendamento", descricao: "Quando um agendamento for criado." },
  { valor: "updated", label: "Agendamento atualizado", descricao: "Quando data, horario ou dados forem alterados." },
  { valor: "status_changed", label: "Mudanca de status", descricao: "Quando o status mudar (confirmado, realizado etc.)." },
  { valor: "cancelled", label: "Agendamento cancelado", descricao: "Quando o agendamento for marcado como cancelado." },
  { valor: "deleted", label: "Agendamento excluido", descricao: "Quando um agendamento for removido." },
  {
    valor: "whatsapp_reserva_resposta",
    label: "Resposta do WhatsApp",
    descricao: "Quando o paciente responder ao botao de confirmacao da reserva pelo WhatsApp.",
  },
];

export const TIPOS_PUSH_FINANCEIRO_OPCOES: Array<{ valor: string; label: string; descricao: string }> = [
  { valor: "os_generated", label: "OS gerada", descricao: "Quando uma ordem de servico for gerada." },
  { valor: "payment_received", label: "Pagamento recebido", descricao: "Quando uma OS for marcada como paga." },
  { valor: "os_deleted", label: "OS excluida", descricao: "Quando uma ordem de servico for removida." },
  { valor: "payment_pending", label: "Lembrete de pendencia", descricao: "Quando a OS segue pendente apos X horas." },
];

export const TIPOS_PUSH_WHATSAPP_OPCOES: Array<{ valor: string; label: string; descricao: string }> = [
  { valor: "mensagem_recebida", label: "Mensagem recebida", descricao: "Quando chegar uma nova mensagem de um contato no WhatsApp." },
];

export const TIPOS_PUSH_OPCOES = [...TIPOS_PUSH_AGENDA_OPCOES, ...TIPOS_PUSH_FINANCEIRO_OPCOES, ...TIPOS_PUSH_WHATSAPP_OPCOES];

export const TIPOS_PUSH_VALIDOS = new Set(TIPOS_PUSH_OPCOES.map((item) => item.valor));

export const TIPOS_PUSH_PRIORIDADE_ALTA_PADRAO = ["os_deleted", "payment_pending"];

export const PERFIS_PUSH_PRESETS: PerfilPushPreset[] = [
  {
    perfil: "recepcao",
    titulo: "Recepcao",
    descricao: "Foco em agenda e fluxo geral de atendimento.",
    tipos: ["created", "updated", "status_changed", "cancelled", "deleted", "os_generated", "mensagem_recebida"],
    alta_prioridade: ["status_changed", "cancelled", "deleted"],
    agrupar: true,
    lembrete_pendencias: false,
    lembrete_horas: 6,
  },
  {
    perfil: "financeiro",
    titulo: "Financeiro",
    descricao: "Foco em OS, recebimentos e pendencias de pagamento.",
    tipos: ["os_generated", "payment_received", "os_deleted", "payment_pending"],
    alta_prioridade: ["os_deleted", "payment_pending"],
    agrupar: true,
    lembrete_pendencias: true,
    lembrete_horas: 6,
  },
  {
    perfil: "medico",
    titulo: "Medico",
    descricao: "Foco em mudancas de agenda e eventos clinicos.",
    tipos: ["created", "updated", "status_changed", "cancelled", "deleted", "os_generated"],
    alta_prioridade: ["status_changed", "cancelled"],
    agrupar: false,
    lembrete_pendencias: false,
    lembrete_horas: 8,
  },
];

export const normalizarTiposPushAgenda = (valor: unknown): string[] => {
  if (valor == null) {
    return TIPOS_PUSH_OPCOES.map((item) => item.valor);
  }

  const bruto = Array.isArray(valor)
    ? valor
    : String(valor)
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);

  const vistos = new Set<string>();
  const normalizado: string[] = [];
  for (const item of bruto) {
    const chave = String(item || "").trim().toLowerCase();
    if (!TIPOS_PUSH_VALIDOS.has(chave) || vistos.has(chave)) {
      continue;
    }
    vistos.add(chave);
    normalizado.push(chave);
  }
  return normalizado;
};

export const normalizarTiposPrioridadeAltaPush = (valor: unknown): string[] => {
  if (valor == null) {
    return [...TIPOS_PUSH_PRIORIDADE_ALTA_PADRAO];
  }
  return normalizarTiposPushAgenda(valor);
};
