"use client";

// Visão panorâmica do dia ou da semana: grade de horários com a ocupação.
// Antes ficava dentro de app/agenda/page.tsx; o texto do bloco e o mesmo.

import type { Dispatch, SetStateAction } from "react";
import { Fragment } from "react";
import { slotDentroDaJornada } from "@/lib/agenda-config";
import { obterOrigemAtendimentoMeta, obterTituloAgendamentoPorOrigem } from "@/lib/agenda-shared-actions";
import type { Agendamento } from "../tipos";
import { obterEstadoPrazoReserva } from "../utilitarios";

export type PanoramicaAgendaProps = {
  modoVisualizacao: "panoramica-dia" | "panoramica-semana";
  formatarDiaPanoramica: (data: string) => string;
  diasPanoramica: string[];
  jornadaPanoramicaPorDia: Map<string, { fechado: boolean; inicio: string; fim: string; motivo: string; }>;
  slotsPanoramica: string[];
  mapaOcupacao: Map<string, Agendamento[]>;
  isAdmin: boolean;
  abrirNovoNoHorario: (data: string, hora: string) => void;
  agoraReservas: number;
  setAgendamentoEditando: Dispatch<SetStateAction<Agendamento | null>>;
  setSlotSelecionado: Dispatch<SetStateAction<{ data: string; hora: string; } | null>>;
  setModalAberto: Dispatch<SetStateAction<boolean>>;
};

export default function PanoramicaAgenda({
  modoVisualizacao,
  formatarDiaPanoramica,
  diasPanoramica,
  jornadaPanoramicaPorDia,
  slotsPanoramica,
  mapaOcupacao,
  isAdmin,
  abrirNovoNoHorario,
  agoraReservas,
  setAgendamentoEditando,
  setSlotSelecionado,
  setModalAberto,
}: PanoramicaAgendaProps) {
  return (
    <>
      <div className="bg-white shadow rounded-lg overflow-hidden border">
        <div className="px-4 py-3 border-b bg-gray-50 flex items-center justify-between">
          <div className="text-sm text-gray-700 font-medium">
            {modoVisualizacao === "panoramica-semana"
              ? `Semana de ${formatarDiaPanoramica(diasPanoramica[0])} até ${formatarDiaPanoramica(diasPanoramica[diasPanoramica.length - 1])}`
              : `Dia ${formatarDiaPanoramica(diasPanoramica[0])}`}
          </div>
          <div className="text-xs text-gray-500">
            Clique em um horário livre para agendar
          </div>
        </div>

        <div className="overflow-auto">
          <div
            className="grid min-w-[860px]"
            style={{ gridTemplateColumns: `80px repeat(${diasPanoramica.length}, minmax(180px, 1fr))` }}
          >
            <div className="sticky top-0 z-20 bg-gray-100 border-b border-r px-2 py-2 text-xs font-semibold text-gray-600">
              Hora
            </div>
            {diasPanoramica.map((dia) => (
              <div
                key={`head-${dia}`}
                className="sticky top-0 z-10 bg-gray-100 border-b border-r px-3 py-2 text-sm font-semibold text-gray-700"
              >
                <div>{formatarDiaPanoramica(dia)}</div>
                {jornadaPanoramicaPorDia.get(dia)?.fechado && (
                  <div className="mt-1 inline-flex items-center rounded-full bg-gray-200 px-2 py-0.5 text-[10px] font-medium text-gray-700">
                    Agenda fechada
                  </div>
                )}
              </div>
            ))}

            {slotsPanoramica.map((slot) => (
              <Fragment key={`row-${slot}`}>
                <div
                  key={`hora-${slot}`}
                  className="border-b border-r px-2 py-3 text-xs font-medium text-gray-500 bg-gray-50"
                >
                  {slot}
                </div>
                {diasPanoramica.map((dia) => {
                  const chave = `${dia}|${slot}`;
                  const itens = mapaOcupacao.get(chave) || [];
                  const jornadaDia = jornadaPanoramicaPorDia.get(dia);
                  const slotDisponivel = jornadaDia ? slotDentroDaJornada(slot, jornadaDia) : false;

                  if (itens.length === 0 && !slotDisponivel) {
                    if (isAdmin) {
                      return (
                        <button
                          key={chave}
                          type="button"
                          onClick={() => abrirNovoNoHorario(dia, slot)}
                          className="border-b border-r px-2 py-2 text-left bg-amber-50 hover:bg-amber-100 text-amber-700 transition-colors"
                          title={jornadaDia?.motivo || "Agenda fechada"}
                        >
                          <div className="text-xs font-semibold">Agenda fechada</div>
                          <div className="text-[11px]">Agendar com confirmação</div>
                        </button>
                      );
                    }

                    return (
                      <div
                        key={chave}
                        className="border-b border-r px-2 py-2 text-left bg-gray-100 text-gray-400"
                        title={jornadaDia?.motivo || "Agenda fechada"}
                      >
                        <div className="text-xs font-semibold text-gray-600">Agenda fechada</div>
                      </div>
                    );
                  }

                  if (itens.length === 0) {
                    return (
                      <button
                        key={chave}
                        onClick={() => abrirNovoNoHorario(dia, slot)}
                        className="border-b border-r px-2 py-2 text-left bg-emerald-50 hover:bg-emerald-100 transition-colors"
                      >
                        <div className="text-xs font-semibold text-emerald-700">Livre</div>
                        <div className="text-[11px] text-emerald-600">Clique para agendar</div>
                      </button>
                    );
                  }

                  const primeiro = itens[0];
                  const statusPrimeiro = String(primeiro.status || "");
                  const origemPrimeiro = obterOrigemAtendimentoMeta(primeiro.origem_atendimento);
                  const tituloPrimeiro = obterTituloAgendamentoPorOrigem(primeiro.origem_atendimento, primeiro.clinica);
                  const slotReservado = statusPrimeiro === "Reservado";
                  const prazoReservaPrimeiro = obterEstadoPrazoReserva(primeiro, agoraReservas);
                  const reservaEmAlerta = Boolean(prazoReservaPrimeiro?.emAlerta);
                  const slotClasses = slotReservado && reservaEmAlerta
                    ? {
                        container: `border-b border-r px-2 py-2 text-left transition-colors ${
                          prazoReservaPrimeiro?.critico
                            ? "bg-red-100 hover:bg-red-200 ring-2 ring-inset ring-red-500"
                            : "bg-amber-100 hover:bg-amber-200 ring-2 ring-inset ring-amber-400"
                        }`,
                        titulo: prazoReservaPrimeiro?.critico
                          ? "text-xs font-black text-red-900 truncate"
                          : "text-xs font-black text-amber-900 truncate",
                        texto: prazoReservaPrimeiro?.critico
                          ? "text-[11px] text-red-800 truncate"
                          : "text-[11px] text-amber-800 truncate",
                        extra: prazoReservaPrimeiro?.critico
                          ? "text-[11px] text-red-700"
                          : "text-[11px] text-amber-700",
                        badge: prazoReservaPrimeiro?.critico
                          ? "inline-flex items-center rounded-full border border-red-600 bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white animate-pulse"
                          : "inline-flex items-center rounded-full border border-amber-500 bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-white",
                      }
                    : slotReservado
                    ? {
                        container: "border-b border-r px-2 py-2 text-left bg-amber-50 hover:bg-amber-100 transition-colors",
                        titulo: "text-xs font-bold text-amber-800 truncate",
                        texto: "text-[11px] text-amber-700 truncate",
                        extra: "text-[11px] text-amber-600",
                        badge: "inline-flex items-center rounded-full border border-amber-200 bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800",
                      }
                    : {
                        container: "border-b border-r px-2 py-2 text-left bg-red-50 hover:bg-red-100 transition-colors",
                        titulo: "text-xs font-bold text-red-800 truncate",
                        texto: "text-[11px] text-red-600 truncate",
                        extra: "text-[11px] text-red-500",
                        badge: "inline-flex items-center rounded-full border border-red-200 bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-800",
                      };
                  return (
                    <button
                      key={chave}
                      onClick={() => { setAgendamentoEditando(primeiro); setSlotSelecionado(null); setModalAberto(true); }}
                      className={slotClasses.container}
                    >
                      <div className={slotClasses.titulo}>
                        {tituloPrimeiro}
                      </div>
                      <div className="mt-1 mb-1 flex flex-wrap gap-1">
                        <span className={origemPrimeiro.compactBadgeClassName}>{origemPrimeiro.label}</span>
                        <span className={slotClasses.badge}>{statusPrimeiro || "Agendado"}</span>
                      </div>
                      {reservaEmAlerta && prazoReservaPrimeiro && (
                        <div className={`${slotClasses.extra} mb-1 font-black uppercase`}>
                          Atenção: {prazoReservaPrimeiro.label}
                        </div>
                      )}
                      <div className={slotClasses.texto}>
                        {primeiro.paciente || "Animal nao informado"}
                      </div>
                      <div className={slotClasses.texto}>
                        Tutor: {primeiro.tutor || "Nao informado"}
                      </div>
                      {primeiro.servico && (
                        <div className={`${slotClasses.extra} truncate`}>
                          {primeiro.servico}
                        </div>
                      )}
                      {itens.length > 1 && (
                        <div className={`${slotClasses.extra} font-medium`}>
                          +{itens.length - 1} no mesmo slot
                        </div>
                      )}
                    </button>
                  );
                })}
              </Fragment>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
