// Funcoes da tela do Financeiro que nao dependem do estado da pagina.

import { CheckCircle, Clock, XCircle } from "lucide-react";
import { calendarDateInput, formatCalendarDate, operationalTodayDateInput } from "@/lib/calendar-date";
import type { OrdemServico } from "./tipos";

export const valorEmAbertoOS = (os: OrdemServico): number => {
  const saldo = os.valor_em_aberto;
  return Number(Number(saldo ?? os.valor_final ?? 0).toFixed(2));
};

export const statusExibidoOS = (os: OrdemServico): string =>
  os.status === "Pendente" && Number(os.valor_recebido || 0) > 0 ? "Parcial" : os.status;

export const gerarPagamentoId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

export const gerarRecebimentoId = () =>
  globalThis.crypto?.randomUUID?.() || `receb-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;

export const parseMoneyValue = (value: string): number => {
  const normalizado = String(value || "").replace(",", ".").trim();
  const parsed = Number.parseFloat(normalizado);
  if (!Number.isFinite(parsed)) return 0;
  return parsed;
};

export const toMoneyInput = (value: number): string => {
  if (!Number.isFinite(value)) return "0.00";
  return value.toFixed(2);
};

export const formatarValor = (valor: number) => {
  return valor?.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) || 'R$ 0,00';
};

export const formatarData = (data: string) => {
  return formatCalendarDate(data);
};

export const formatarDataHoraCurta = (data: string) => {
  if (!data) return "-";
  return new Date(data).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export const hojeLocalISO = () => {
  return operationalTodayDateInput();
};

export const normalizarDataISO = (valor?: string | null) => {
  return calendarDateInput(valor);
};

export const getStatusIcon = (status: string) => {
  switch (status) {
    case 'Pago':
    case 'Recebido':
      return <CheckCircle className="w-4 h-4 text-green-500" />;
    case 'Pendente':
    case 'Parcial':
      return <Clock className="w-4 h-4 text-yellow-500" />;
    case 'Cancelado':
      return <XCircle className="w-4 h-4 text-red-500" />;
    default:
      return <Clock className="w-4 h-4 text-gray-400" />;
  }
};

export const getStatusColor = (status: string) => {
  switch (status) {
    case 'Pago':
    case 'Recebido':
      return 'bg-green-100 text-green-800';
    case 'Pendente':
    case 'Parcial':
      return 'bg-yellow-100 text-yellow-800';
    case 'Cancelado':
      return 'bg-red-100 text-red-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
};

export const getCategoriaNome = (categoria: string) => {
  const categorias: Record<string, string> = {
    consulta: "Consulta",
    exame: "Exame",
    cirurgia: "Cirurgia",
    medicamento: "Medicamento",
    banho_tosa: "Banho e Tosa",
    produto: "Produto",
    salario: "Salario",
    aluguel: "Aluguel",
    fornecedor: "Fornecedor",
    imposto: "Imposto",
    manutencao: "Manutencao",
    marketing: "Marketing",
    outros: "Outros",
  };
  return categorias[categoria] || categoria;
};

export const montarQueryString = (params: Record<string, string | number | undefined>) => {
  const query = new URLSearchParams();
  for (const [chave, valor] of Object.entries(params)) {
    if (valor === undefined || valor === null || valor === "") {
      continue;
    }
    query.set(chave, String(valor));
  }
  const encoded = query.toString();
  return encoded ? `?${encoded}` : "";
};

export const parseNovoValorFinalOS = (raw: string): number | null => {
  const normalizado = raw.trim().replace(",", ".");
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalizado)) return null;
  const centavos = Math.round(Number(normalizado) * 100);
  if (!Number.isSafeInteger(centavos) || centavos <= 0 || centavos > 9_999_999_999) return null;
  return centavos / 100;
};

export const normalizarTelefoneWhatsApp = (telefone: string) => {
  let digitos = String(telefone || "").replace(/\D/g, "");
  while (digitos.startsWith("0")) {
    digitos = digitos.slice(1);
  }
  if (!digitos) return "";
  if (digitos.startsWith("55")) return digitos;
  if (digitos.length >= 10 && digitos.length <= 11) return `55${digitos}`;
  return digitos;
};

export const formatarDataArquivo = () => operationalTodayDateInput();

export const abrirDownloadBlob = (blob: Blob, filename: string) => {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

export const abrirMailtoComMensagem = (email: string, subject: string, body: string) => {
  const params = new URLSearchParams();
  params.set("subject", subject);
  params.set("body", body);
  const to = email ? email.trim() : "";
  window.open(`mailto:${to}?${params.toString()}`, "_self");
};

export const abrirWhatsAppComMensagem = (telefone: string, mensagem: string) => {
  const numero = normalizarTelefoneWhatsApp(telefone || "");
  const destino = numero ? `https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}` : `https://wa.me/?text=${encodeURIComponent(mensagem)}`;
  window.open(destino, "_blank", "noopener,noreferrer");
};

export const compartilharArquivoSeDisponivel = async (blob: Blob, filename: string, title: string, text: string) => {
  if (typeof navigator === "undefined" || typeof navigator.share !== "function") {
    return false;
  }

  try {
    const file = new File([blob], filename, { type: "application/pdf" });
    const payload = { title, text, files: [file] };
    if (typeof navigator.canShare === "function" && !navigator.canShare(payload)) {
      return false;
    }
    await navigator.share(payload);
    return true;
  } catch (error: any) {
    if (error?.name === "AbortError") {
      return true;
    }
    return false;
  }
};

export const extrairDetalheErroDownload = async (error: any) => {
  const payload = error?.response?.data;
  if (payload instanceof Blob) {
    try {
      const texto = await payload.text();
      const json = JSON.parse(texto);
      return String(json?.detail || texto || "");
    } catch {
      return "";
    }
  }
  if (typeof payload?.detail === "string") {
    return payload.detail;
  }
  return "";
};

export const criarIdempotencyKeyWhatsApp = (prefixo: string, osId: number) =>
  typeof globalThis.crypto?.randomUUID === "function"
    ? globalThis.crypto.randomUUID()
    : `${prefixo}-${osId}-${Date.now()}`;
