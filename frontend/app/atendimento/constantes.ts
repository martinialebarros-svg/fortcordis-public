import type { AdendoTipo, ConsultaEditorEtapa, ExameFiltroRapido, ExameFluxoStatus } from "./tipos";
import {
  CheckCircle2,
  ClipboardPlus,
  Clock3,
  FileText,
  FileUp,
  History,
  Paperclip,
} from "lucide-react";
import type { ClinicalFieldKey } from "@/lib/atendimento-clinical-notes";

export const ADENDO_TIPO_OPCOES: Array<{ value: AdendoTipo; label: string; ajuda: string }> = [
  {
    value: "resultado_exame",
    label: "Resultado de exame",
    ajuda: "O tutor enviou o exame solicitado na consulta.",
  },
  {
    value: "receita_complementar",
    label: "Receita complementar",
    ajuda: "Ajuste de tratamento depois da alta.",
  },
  {
    value: "orientacao",
    label: "Orientacao ao tutor",
    ajuda: "Contato, retorno por telefone ou WhatsApp.",
  },
  { value: "evolucao", label: "Evolucao clinica", ajuda: "Acompanhamento do quadro." },
];

// === CONSTANTES ===

export const STATUS_ATENDIMENTO = [
  "Triagem",
  "Em atendimento",
  "Aguardando exames",
  "Retorno agendado",
  "Concluido",
];
export const MUCOSAS = ["Rosadas", "Palidas", "Ictericas", "Cianoticas", "Hiperemicas"];
export const HIDRATACAO = ["Normal", "Desidratado leve", "Desidratado moderado", "Desidratado grave"];
export const PROGNOSTICO = ["Favoravel", "Reservado", "Ruim"];
export const ESCALA_ECC = [1, 2, 3, 4, 5, 6, 7, 8, 9];
export const EXAME_FILTRO_OPCOES: Array<{ key: ExameFiltroRapido; label: string }> = [
  { key: "todos", label: "Todos" },
  { key: "aguardando_arquivo", label: "Sem arquivo" },
  { key: "arquivo_anexado", label: "Com arquivo" },
  { key: "interpretado", label: "Interpretados" },
  { key: "liberado_portal", label: "No portal" },
];
export const EXAME_STATUS_META: Record<ExameFluxoStatus, { label: string; chipClass: string; cardClass: string }> = {
  aguardando_arquivo: {
    label: "Aguardando arquivo",
    chipClass: "bg-amber-100 text-amber-700",
    cardClass: "border-amber-200 bg-amber-50/60",
  },
  arquivo_anexado: {
    label: "Arquivo anexado",
    chipClass: "bg-sky-100 text-sky-700",
    cardClass: "border-sky-200 bg-sky-50/50",
  },
  interpretado: {
    label: "Interpretado",
    chipClass: "bg-emerald-100 text-emerald-700",
    cardClass: "border-emerald-200 bg-emerald-50/50",
  },
  liberado_portal: {
    label: "Liberado no portal",
    chipClass: "bg-violet-100 text-violet-700",
    cardClass: "border-violet-200 bg-violet-50/50",
  },
};

export const TIMELINE_EVENTO_META: Record<
  string,
  { label: string; icon: typeof ClipboardPlus; dotClass: string; badgeClass: string }
> = {
  atendimento: {
    label: "Atendimento",
    icon: ClipboardPlus,
    dotClass: "border-teal-100 bg-teal-500",
    badgeClass: "bg-teal-100 text-teal-700",
  },
  evolucao: {
    label: "Evolucao",
    icon: Clock3,
    dotClass: "border-sky-100 bg-sky-500",
    badgeClass: "bg-sky-100 text-sky-700",
  },
  exame_solicitado: {
    label: "Exame solicitado",
    icon: FileUp,
    dotClass: "border-amber-100 bg-amber-500",
    badgeClass: "bg-amber-100 text-amber-700",
  },
  exame_resultado: {
    label: "Resultado de exame",
    icon: CheckCircle2,
    dotClass: "border-emerald-100 bg-emerald-500",
    badgeClass: "bg-emerald-100 text-emerald-700",
  },
  anexo: {
    label: "Anexo",
    icon: Paperclip,
    dotClass: "border-violet-100 bg-violet-500",
    badgeClass: "bg-violet-100 text-violet-700",
  },
  laudo: {
    label: "Laudo",
    icon: FileText,
    dotClass: "border-rose-100 bg-rose-500",
    badgeClass: "bg-rose-100 text-rose-700",
  },
};
export const TIMELINE_EVENTO_META_PADRAO = {
  label: "Evento",
  icon: History,
  dotClass: "border-slate-100 bg-slate-400",
  badgeClass: "bg-slate-100 text-slate-600",
};

export const CONSULTA_EDITOR_ETAPAS: Array<{
  key: ConsultaEditorEtapa;
  titulo: string;
  descricao: string;
  campos: ClinicalFieldKey[];
}> = [
  {
    key: "anamnese",
    titulo: "Anamnese e exame",
    descricao: "Queixa, historia e avaliacao fisica",
    campos: ["queixa_principal", "anamnese", "exame_fisico", "dados_clinicos"],
  },
  {
    key: "diagnostico",
    titulo: "Diagnostico",
    descricao: "Hipoteses e definicao clinica",
    campos: ["diagnostico_principal", "diagnostico_secundario", "diagnostico_diferencial"],
  },
  {
    key: "plano",
    titulo: "Plano e retorno",
    descricao: "Conduta terapeutica e seguimento",
    campos: ["plano_terapeutico", "retorno_recomendado", "motivo_retorno", "observacoes"],
  },
];

export const ATENDIMENTO_ATTACHMENT_ALLOWED_EXTENSIONS = [".pdf", ".jpg", ".jpeg", ".png", ".webp"] as const;
export const ATENDIMENTO_ATTACHMENT_ACCEPT = ATENDIMENTO_ATTACHMENT_ALLOWED_EXTENSIONS.join(",");
export const ATENDIMENTO_ATTACHMENT_MAX_SIZE_BYTES = 25 * 1024 * 1024;

// Valor exato que o Portal usa para autorizar acesso da clinica parceira
// (backend/app/core/portal_release.py). Nao recalcular status de exame no
// cliente: a liberacao e propriedade do servidor.
export const PORTAL_EXAME_STATUS_LIBERADO = "Liberado no portal";

export const ATENDIMENTO_DRAFT_KEY = "fortcordis:atendimento:draft:v1";
export const AUTOSAVE_DELAY_MS = 1800;
