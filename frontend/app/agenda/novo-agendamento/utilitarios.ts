// Constantes e funcoes auxiliares da janela de novo agendamento, sem estado.
// Antes ficavam em NovoAgendamentoModal.tsx; o corpo de cada uma e o mesmo.


import { patientAgeForm } from "@/lib/paciente-idade";
import { coordenadasSaoConfiaveis } from "@/lib/coordinates";
import {
  criarPrazoPadraoReserva,
  type ReservaManualDestinatario,
} from "@/lib/agenda-reserva-manual";

import type {
  SugestaoHorarioItem,
  AssistenteDecisao,
  EtapaWizardNovo,
  PacienteOption,
  ClinicaOption,
  FormDataAgenda,
  NovoTutorForm,
  NovoAnimalForm,
  ConflitoDeslocamentoDetail,
  ReservaExpiradaDetail,
} from "./tipos";

export const LIMITE_MINUTOS_PROXIMIDADE = 25;

export const LIMITE_ESTENDIDO_EXTRA_MIN = 15;

export const COOLDOWN_POPUP_PROXIMIDADE_MS = 60_000;

export const ETAPAS_WIZARD_NOVO: EtapaWizardNovo[] = [
  {
    id: "preparo",
    titulo: "Preparar dados",
    descricao: "Selecionar destino operacional, servico e data.",
  },
  {
    id: "ofertas",
    titulo: "Panorama de ofertas",
    descricao: "Visualizar todas as opcoes sugeridas pelo assistente.",
  },
  {
    id: "desfecho",
    titulo: "Desfecho",
    descricao: "Registrar aceite ou recusa com justificativa para fluxo de excecao.",
  },
];

export const resolverIndiceEtapaWizardNovo = (
  prontoParaSugerir: boolean,
  decisao: AssistenteDecisao
): number => {
  if (decisao === "aceito" || decisao === "sem_opcao") {
    return 2;
  }
  if (!prontoParaSugerir) {
    return 0;
  }
  return 1;
};

export const ULTIMO_WHATSAPP_STORAGE_PREFIX = "fortcordis:agenda:ultimo-whatsapp:v1";

export function obterUltimoWhatsappStorageKey(tipo: ReservaManualDestinatario, id: string): string | null {
  if (!id) return null;
  return `${ULTIMO_WHATSAPP_STORAGE_PREFIX}:${tipo}:${id}`;
}

export function lerUltimoWhatsappSelecionado(tipo: ReservaManualDestinatario, id: string): string {
  if (typeof window === "undefined") return "";
  const key = obterUltimoWhatsappStorageKey(tipo, id);
  if (!key) return "";
  try {
    return window.localStorage.getItem(key) || "";
  } catch {
    return "";
  }
}

export function salvarUltimoWhatsappSelecionado(tipo: ReservaManualDestinatario, id: string, telefone: string): void {
  if (typeof window === "undefined" || !telefone) return;
  const key = obterUltimoWhatsappStorageKey(tipo, id);
  if (!key) return;
  try {
    window.localStorage.setItem(key, telefone);
  } catch {
    // localStorage indisponivel (modo privado, quota, etc.) - segue sem lembrar.
  }
}

export const buildInitialFormData = (defaultDate?: string, defaultTime?: string): FormDataAgenda => ({
  origem_atendimento: "clinica_parceira",
  tutor_id: "",
  paciente_id: "",
  clinica_id: "",
  clinica_nova_nome: "",
  clinica_nova_razao_social: "",
  clinica_nova_tabela_preco_id: "1",
  servico_id: "",
  data: defaultDate || "",
  hora: defaultTime || "",
  marcar_como_reserva: false,
  reserva_destinatario_manual: "clinica",
  reserva_prazo_horas: "3",
  reserva_prazo_confirmacao: criarPrazoPadraoReserva(),
  observacoes: "",
});

export const buildInitialTutorForm = (): NovoTutorForm => ({
  identificacao_pendente: true,
  origem_cadastro: "",
  identificacao_observacoes: "",
  id: "",
  nome: "",
  telefone: "",
  whatsapp: "",
  email: "",
  cpf: "",
  cep: "",
  endereco: "",
  numero: "",
  complemento: "",
  bairro: "",
  cidade: "",
  estado: "CE",
  latitude: null,
  longitude: null,
  place_id: "",
  endereco_normalizado: "",
});

export const buildInitialAnimalForm = (tutorId = ""): NovoAnimalForm => ({
  tutor_id: tutorId,
  nome: "",
  especie: "",
  raca: "",
  sexo: "",
  peso_kg: "",
  ...patientAgeForm(),
  microchip: "",
  observacoes: "",
});

export const normalizeSearchText = (value?: string | null): string =>
  String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

export const matchesSearch = (value: string, query: string): boolean => {
  const normalizedQuery = normalizeSearchText(query);
  if (!normalizedQuery) return true;

  const normalizedValue = normalizeSearchText(value);
  const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
  const flexibleValue = normalizedValue.replace(/(.)\1+/g, "$1");
  return tokens.every((token) => {
    const flexibleToken = token.replace(/(.)\1+/g, "$1");
    return (
      normalizedValue.includes(token) ||
      flexibleValue.includes(flexibleToken)
    );
  });
};

export const formatarEnderecoClinica = (clinica?: ClinicaOption | null): string => {
  if (!clinica) return "";

  const enderecoLinha = [
    clinica.endereco,
    clinica.numero,
    clinica.complemento,
  ]
    .map((item) => String(item || "").trim())
    .filter(Boolean)
    .join(", ");

  const regiaoLinha = [
    clinica.bairro,
    [clinica.cidade, clinica.estado].map((item) => String(item || "").trim()).filter(Boolean).join("/"),
    clinica.cep,
  ]
    .map((item) => String(item || "").trim())
    .filter(Boolean)
    .join(" - ");

  return [enderecoLinha, regiaoLinha].filter(Boolean).join(" - ");
};

export const formatarResumoPaciente = (paciente: PacienteOption): string => {
  const detalhes = [
    paciente.tutor ? `Tutor: ${paciente.tutor}` : "",
    paciente.especie || "",
    paciente.raca || "",
  ].filter(Boolean);

  return detalhes.join(" - ");
};

export const tutorTemGeorreferenciamento = (tutor?: {
  latitude?: number | null;
  longitude?: number | null;
  georreferenciado?: boolean;
} | null): boolean => {
  if (!tutor) return false;
  return coordenadasSaoConfiaveis(tutor.latitude, tutor.longitude);
};

export const clinicaTemGeorreferenciamento = (clinica?: ClinicaOption | null): boolean =>
  coordenadasSaoConfiaveis(clinica?.latitude, clinica?.longitude);

export const resumoEnderecoTutor = (tutor?: {
  endereco?: string | null;
  numero?: string | null;
  complemento?: string | null;
  bairro?: string | null;
  cidade?: string | null;
  estado?: string | null;
  cep?: string | null;
} | null): string => {
  if (!tutor) return "";

  const linha1 = [tutor.endereco, tutor.numero, tutor.complemento]
    .map((item) => String(item || "").trim())
    .filter(Boolean)
    .join(", ");
  const linha2 = [
    tutor.bairro,
    [tutor.cidade, tutor.estado].map((item) => String(item || "").trim()).filter(Boolean).join("/"),
    tutor.cep,
  ]
    .map((item) => String(item || "").trim())
    .filter(Boolean)
    .join(" - ");

  return [linha1, linha2].filter(Boolean).join(" - ");
};

export const formatarMoedaBRL = (valor: number): string => {
  return Number(valor || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
  });
};

export const rotularFonteDeslocamento = (fonte?: string | null): string => {
  const valor = String(fonte || "").trim().toLowerCase();
  if (!valor) return "Fonte nao informada";
  if (valor.startsWith("google_")) return "Google Maps";
  if (valor.startsWith("heuristica")) return "Heuristica local";
  if (valor === "mesma_clinica") return "Mesma clinica";
  if (valor === "clinica_indefinida") return "Clinica indefinida";
  if (valor === "sem_matriz") return "Sem matriz";
  return valor.replaceAll("_", " ");
};

export const nomeClinicaLegivel = (nome?: string | null): string => {
  const valor = String(nome || "").trim();
  return valor || "destino nao informado";
};

export const fraseDeslocamentoEntreClinicas = (origem?: string | null, destino?: string | null, duracaoMin = 0): string => {
  const origemNome = nomeClinicaLegivel(origem);
  const destinoNome = nomeClinicaLegivel(destino);
  if (origemNome.toLocaleLowerCase("pt-BR") === destinoNome.toLocaleLowerCase("pt-BR")) {
    return `Deslocamento local em ${origemNome}: ${duracaoMin} min.`;
  }
  return `Deslocamento entre ${origemNome} e ${destinoNome} de ${duracaoMin} min.`;
};

export const detalharComposicaoDeslocamento = (
  totalMinutos?: number | null,
  anteriorMinutos?: number | null,
  proximoMinutos?: number | null,
  clinicaDestino?: string | null,
  clinicaAnterior?: string | null,
  clinicaProximo?: string | null,
  haAgendamentoAnterior = false,
  haAgendamentoProximo = false
): string => {
  const total = Number.isFinite(Number(totalMinutos)) ? Math.max(0, Number(totalMinutos)) : 0;
  const anterior = Number.isFinite(Number(anteriorMinutos)) ? Math.max(0, Number(anteriorMinutos)) : 0;
  const proximo = Number.isFinite(Number(proximoMinutos)) ? Math.max(0, Number(proximoMinutos)) : 0;
  const destino = String(clinicaDestino || "").trim() || "destino selecionado";
  const partes: string[] = [];

  if (haAgendamentoAnterior) {
    partes.push(fraseDeslocamentoEntreClinicas(clinicaAnterior, destino, anterior));
  } else {
    partes.push("Nao ha agendamentos anteriores ainda.");
  }

  if (haAgendamentoProximo) {
    partes.push(fraseDeslocamentoEntreClinicas(destino, clinicaProximo, proximo));
  } else {
    partes.push("Nao ha agendamentos posteriores ainda.");
  }

  partes.push(`Total estimado entre atendimentos: ${total} min.`);
  return partes.join(" ");
};

export const resumirDeslocamentoSugestao = (item: SugestaoHorarioItem): string => {
  const fontes = [item.anterior?.fonte, item.proximo?.fonte].filter(Boolean) as string[];
  const detalheComposicao = detalharComposicaoDeslocamento(
    item.tempo_deslocamento_total_min,
    item.anterior?.duracao_deslocamento_min,
    item.proximo?.duracao_deslocamento_min,
    undefined,
    item.anterior?.clinica,
    item.proximo?.clinica,
    Boolean(item.anterior),
    Boolean(item.proximo)
  );
  if (fontes.length === 0) {
    return `Composicao do deslocamento: ${detalheComposicao}.`;
  }

  const fontesUnicas = Array.from(new Set(fontes.map((fonte) => rotularFonteDeslocamento(fonte))));
  return `Composicao do deslocamento: ${detalheComposicao}. Fonte do deslocamento: ${fontesUnicas.join(" + ")}.`;
};

export const resumirPrimeiraSaidaSugestao = (item: SugestaoHorarioItem): string | null => {
  if (item.anterior || item.origem_primeira_saida !== "base_operacional") return null;
  const tempoBase = item.tempo_deslocamento_base_min;
  const viagem = typeof tempoBase === "number" && Number.isFinite(tempoBase)
    ? `Trajeto estimado casa → primeiro atendimento: ${tempoBase} min`
    : "Casa → primeiro atendimento: tempo de viagem indisponivel";
  const fonte = item.fonte_deslocamento_base
    ? ` (${rotularFonteDeslocamento(item.fonte_deslocamento_base)})`
    : "";
  const [dataMinima, horaMinima] = String(item.inicio_minimo_primeira_saida || "").split(" ");
  const horarioMinimo = /^\d{4}-\d{2}-\d{2}$/.test(dataMinima) && /^\d{2}:\d{2}$/.test(horaMinima)
    ? ` Primeiro inicio estimado com saida da base: ${dataMinima.split("-").reverse().join("/")} as ${horaMinima}.`
    : "";
  return `${viagem}${fonte}.${horarioMinimo}`;
};

// Funções de datas, horários e mensagens de erro da API, sem estado.
// Antes ficavam dentro do componente NovoAgendamentoModal; o corpo de cada uma é o mesmo.

export const parseApiDateTime = (value?: string): Date | null => {
  if (!value) return null;

  const match = value
    .trim()
    .match(/^(\d{4})-(\d{2})-(\d{2})[T\s](\d{2}):(\d{2})(?::(\d{2}))?/);
  if (match) {
    const [, ano, mes, dia, hora, minuto, segundo = "0"] = match;
    const local = new Date(
      Number(ano),
      Number(mes) - 1,
      Number(dia),
      Number(hora),
      Number(minuto),
      Number(segundo),
      0
    );
    if (!Number.isNaN(local.getTime())) {
      return local;
    }
  }

  const normalized = value.includes("T") ? value : value.replace(" ", "T");
  const parsed = new Date(normalized);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

export const toInputDate = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export const agoraFortalezaIso = (): string => {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Fortaleza",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const valor = Object.fromEntries(partes.map((parte) => [parte.type, parte.value]));
  return `${valor.year}-${valor.month}-${valor.day}T${valor.hour}:${valor.minute}:${valor.second}`;
};

export const toBrDate = (isoDate?: string): string => {
  const match = String(isoDate || "")
    .trim()
    .match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return String(isoDate || "").trim();
  const [, year, month, day] = match;
  return `${day}/${month}/${year}`;
};

export const isDataPassada = (isoDate?: string): boolean => {
  const match = String(isoDate || "")
    .trim()
    .match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return false;
  const [, year, month, day] = match;
  const dataSelecionada = new Date(Number(year), Number(month) - 1, Number(day), 0, 0, 0, 0);
  if (Number.isNaN(dataSelecionada.getTime())) return false;
  const agora = new Date();
  const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate(), 0, 0, 0, 0);
  return dataSelecionada.getTime() < hoje.getTime();
};

export const getDiaRelativo = (isoDate?: string): string => {
  const match = String(isoDate || "")
    .trim()
    .match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return "";

  const [, year, month, day] = match;
  const dataReferencia = new Date(Number(year), Number(month) - 1, Number(day), 0, 0, 0, 0);
  if (Number.isNaN(dataReferencia.getTime())) return "";

  const agora = new Date();
  const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate(), 0, 0, 0, 0);
  const diffDias = Math.round((dataReferencia.getTime() - hoje.getTime()) / (24 * 60 * 60 * 1000));

  if (diffDias === 0) return "hoje";
  if (diffDias === 1) return "amanhã";
  if (diffDias === 2) return "depois de amanhã";
  return "";
};

export const toInputTime = (date: Date): string => {
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
};

export const toApiDateTime = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const seconds = String(date.getSeconds()).padStart(2, "0");
  return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}`;
};

export const extrairHoraDataHora = (value: string): string => {
  const [, hora] = String(value || "").split(" ");
  return hora || value;
};

export const extrairMensagemErro = (detail: any, fallback = "Falha inesperada."): string => {
  if (typeof detail === "string" && detail.trim()) return detail;
  if (detail && typeof detail === "object") {
    if (typeof detail.mensagem === "string" && detail.mensagem.trim()) return detail.mensagem;
    if (typeof detail.message === "string" && detail.message.trim()) return detail.message;
    if (typeof detail.detail === "string" && detail.detail.trim()) return detail.detail;
  }
  return fallback;
};

export const extrairConflitoDeslocamento = (error: any): ConflitoDeslocamentoDetail | null => {
  if (error?.response?.status !== 409) return null;
  const detail = error?.response?.data?.detail;
  if (
    detail && typeof detail === "object" &&
    ["CONFLITO_DESLOCAMENTO", "PRIMEIRA_SAIDA_INVIAVEL"].includes(detail.codigo)
  ) {
    return detail as ConflitoDeslocamentoDetail;
  }

  const detailStr = String(detail || "");
  if (detailStr.toLowerCase().includes("deslocamento")) {
    return { mensagem: detailStr, confirmavel: false };
  }
  return null;
};

export const extrairReservaExpirada = (error: any): ReservaExpiradaDetail | null => {
  if (error?.response?.status !== 409) return null;
  const detail = error?.response?.data?.detail;
  if (
    detail &&
    typeof detail === "object" &&
    [
      "CONFIRMACAO_SLOT_RESERVA_EXPIRADA",
      "CONFIRMACAO_REATIVACAO_RESERVA_EXPIRADA",
    ].includes(detail.codigo)
  ) {
    return detail as ReservaExpiradaDetail;
  }
  return null;
};

export const motivoAgendaFechadaConfirmavel = (motivo?: string | null): boolean => {
  const texto = String(motivo || "").trim();
  return [
    "Agenda fechada",
    "Horario fora do funcionamento da agenda",
    "Horario fora da excecao desta data",
  ].some((prefixo) => texto.startsWith(prefixo));
};

export const nomesDeRacaIguais = (primeira: string, segunda: string): boolean =>
  primeira.localeCompare(segunda, "pt-BR", { sensitivity: "base" }) === 0;
