// Funcoes auxiliares da pagina da agenda, sem estado. Antes ficavam em
// page.tsx; o corpo de cada uma e o mesmo.

import { DEFAULT_AGENDA_ROTA_REGRAS } from "@/lib/agenda-route-rules";
import type { Agendamento, ModoVisualizacao, ReservaPrazoEstado } from "./tipos";

export const toDateInput = (date: Date) => {
  const ano = date.getFullYear();
  const mes = String(date.getMonth() + 1).padStart(2, "0");
  const dia = String(date.getDate()).padStart(2, "0");
  return `${ano}-${mes}-${dia}`;
};

export const parseDateInput = (value: string) => {
  const [ano, mes, dia] = value.split("-").map(Number);
  if (!ano || !mes || !dia) {
    return new Date();
  }
  return new Date(ano, mes - 1, dia);
};

export const toTimeInput = (date: Date) => {
  const hora = String(date.getHours()).padStart(2, "0");
  const minuto = String(date.getMinutes()).padStart(2, "0");
  return `${hora}:${minuto}`;
};

export const parseApiDateTime = (value?: string | null): Date | null => {
  if (!value) return null;

  const match = value
    .trim()
    .match(/^(\d{4})-(\d{2})-(\d{2})[T\s](\d{2}):(\d{2})(?::(\d{2}))?/);
  if (match) {
    const [, ano, mes, dia, hora, minuto, segundo = "0"] = match;
    const dataLocal = new Date(
      Number(ano),
      Number(mes) - 1,
      Number(dia),
      Number(hora),
      Number(minuto),
      Number(segundo),
      0
    );
    if (!Number.isNaN(dataLocal.getTime())) {
      return dataLocal;
    }
  }

  const normalizado = value.includes("T") ? value : value.replace(" ", "T");
  const data = new Date(normalizado);
  return Number.isNaN(data.getTime()) ? null : data;
};

export const parseAgendamentoInicioLocal = (ag: Agendamento): Date | null => {
  if (ag.data && ag.hora) {
    const [ano, mes, dia] = String(ag.data).split("-").map(Number);
    const [hora, minuto] = String(ag.hora).split(":").map(Number);
    if (
      Number.isFinite(ano) &&
      Number.isFinite(mes) &&
      Number.isFinite(dia) &&
      Number.isFinite(hora) &&
      Number.isFinite(minuto)
    ) {
      const data = new Date(ano, mes - 1, dia, hora, minuto, 0, 0);
      if (!Number.isNaN(data.getTime())) {
        return data;
      }
    }
  }

  return parseApiDateTime(ag.inicio);
};

export const parseAgendamentoFimLocal = (ag: Agendamento, inicioLocal: Date): Date => {
  const rawInicio = parseApiDateTime(ag.inicio);
  const rawFim = parseApiDateTime(ag.fim);

  if (rawInicio && rawFim && rawFim > rawInicio) {
    const duracaoMs = rawFim.getTime() - rawInicio.getTime();
    return new Date(inicioLocal.getTime() + duracaoMs);
  }

  if (rawFim && rawFim > inicioLocal) {
    return rawFim;
  }

  return new Date(inicioLocal.getTime() + 30 * 60000);
};

export const inicioDaSemana = (value: string) => {
  const data = parseDateInput(value);
  const diaSemana = data.getDay();
  const ajuste = diaSemana === 0 ? -6 : 1 - diaSemana;
  data.setDate(data.getDate() + ajuste);
  return data;
};

export const gerarSlots = (inicioMinutos = 7 * 60, fimMinutos = 20 * 60, intervaloMinutos = 30) => {
  const slots: string[] = [];
  if (!Number.isFinite(inicioMinutos) || !Number.isFinite(fimMinutos) || fimMinutos <= inicioMinutos) {
    return slots;
  }
  for (let minutos = inicioMinutos; minutos < fimMinutos; minutos += intervaloMinutos) {
    const hora = Math.floor(minutos / 60);
    const minuto = minutos % 60;
    slots.push(`${String(hora).padStart(2, "0")}:${String(minuto).padStart(2, "0")}`);
  }
  return slots;
};

export const gerarDatasNoPeriodo = (inicioIso: string, fimIso: string, limiteDias = 93): string[] => {
  if (!inicioIso || !fimIso) return [];
  const inicio = parseDateInput(inicioIso);
  const fim = parseDateInput(fimIso);
  if (Number.isNaN(inicio.getTime()) || Number.isNaN(fim.getTime())) return [];

  const cursor = inicio <= fim ? new Date(inicio) : new Date(fim);
  const limite = inicio <= fim ? fim : inicio;
  const datas: string[] = [];

  while (cursor <= limite && datas.length < limiteDias) {
    datas.push(toDateInput(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }

  return datas;
};

export const hojeLocal = () => {
  return toDateInput(new Date());
};

export const isDateInputValida = (value?: string | null): value is string => {
  if (!value) return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const data = parseDateInput(value);
  if (Number.isNaN(data.getTime())) return false;
  // new Date(2026, 12, 45) "rola" para 2027-02-14; so aceita a data se ela existe de fato.
  return toDateInput(data) === value;
};

export const isModoVisualizacaoValido = (value?: string | null): value is ModoVisualizacao => {
  return value === "lista" || value === "panoramica-dia" || value === "panoramica-semana";
};

export const obterEstadoPrazoReserva = (
  agendamento: Agendamento,
  agoraMs: number
): ReservaPrazoEstado | null => {
  if (agendamento.status !== "Reservado" || !agendamento.reserva_expira_em) {
    return null;
  }
  const prazoMs = new Date(agendamento.reserva_expira_em).getTime();
  if (!Number.isFinite(prazoMs)) return null;

  const minutosRestantes = Math.ceil((prazoMs - agoraMs) / 60_000);
  const vencido = minutosRestantes <= 0;
  const critico = minutosRestantes <= 15;
  const emAlerta = minutosRestantes <= 60;
  let label = "";
  if (vencido) {
    label = "prazo vencido agora";
  } else if (minutosRestantes >= 60) {
    const horas = Math.floor(minutosRestantes / 60);
    const minutos = minutosRestantes % 60;
    label = `expira em ${horas}h${minutos ? ` ${minutos}min` : ""}`;
  } else {
    label = `expira em ${minutosRestantes} min`;
  }
  return { minutosRestantes, label, emAlerta, critico, vencido };
};

export const gerarPagamentoId = () => {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
};

export const toMoneyInput = (value: number): string => {
  if (!Number.isFinite(value)) return "0.00";
  return value.toFixed(2);
};

export const parseMoneyValue = (value: string): number => {
  const normalizado = String(value || "").replace(",", ".").trim();
  const parsed = Number.parseFloat(normalizado);
  if (!Number.isFinite(parsed)) return 0;
  return parsed;
};

export const criarIdempotencyKeyWhatsApp = (prefixo: string, osId: number) =>
  typeof globalThis.crypto?.randomUUID === "function"
    ? globalThis.crypto.randomUUID()
    : `${prefixo}-${osId}-${Date.now()}`;

export const SLOT_INTERVALO_PADRAO_MIN = DEFAULT_AGENDA_ROTA_REGRAS.rendering_policy.slot_interval_min;
