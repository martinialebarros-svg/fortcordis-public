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
