"use client";

// Aviso das reservas com prazo perto de vencer ou vencido.
// Antes ficava dentro de app/agenda/page.tsx; o texto do bloco e o mesmo.

import type { Dispatch, SetStateAction } from "react";
import { AlertCircle } from "lucide-react";
import type { Agendamento, ReservaPrazoEstado } from "../tipos";

export type AvisoReservasEmAlertaProps = {
  reservasEmAlerta: { agendamento: Agendamento; prazo: ReservaPrazoEstado; }[];
  existeReservaCritica: boolean;
  formatarDataHoraAgendamento: (ag: Agendamento) => string;
  setAgendamentoEditando: Dispatch<SetStateAction<Agendamento | null>>;
  setSlotSelecionado: Dispatch<SetStateAction<{ data: string; hora: string; } | null>>;
  setModalAberto: Dispatch<SetStateAction<boolean>>;
};

export default function AvisoReservasEmAlerta({
  reservasEmAlerta,
  existeReservaCritica,
  formatarDataHoraAgendamento,
  setAgendamentoEditando,
  setSlotSelecionado,
  setModalAberto,
}: AvisoReservasEmAlertaProps) {
  return (
    <>
      {reservasEmAlerta.length > 0 && (
        <div
          className={`mb-5 rounded-2xl border-2 p-4 shadow-sm ${
            existeReservaCritica
              ? "border-red-500 bg-red-50 text-red-950"
              : "border-amber-400 bg-amber-50 text-amber-950"
          }`}
          role="alert"
          aria-live="assertive"
        >
          <div className="flex items-start gap-3">
            <AlertCircle
              className={`mt-0.5 h-7 w-7 shrink-0 ${
                existeReservaCritica ? "text-red-600 animate-pulse" : "text-amber-600"
              }`}
            />
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-black uppercase tracking-wide">
                Ação necessária: {reservasEmAlerta.length} reserva(s) perto de expirar
              </h2>
              <p className="mt-1 font-semibold">
                Reforce agora com a clínica a necessidade de enviar os dados do tutor e do pet.
                Se o prazo vencer, o horário voltará a ficar disponível.
              </p>
              <div className="mt-3 grid gap-2">
                {reservasEmAlerta.slice(0, 5).map(({ agendamento, prazo }) => (
                  <div
                    key={agendamento.id}
                    className="flex flex-col gap-2 rounded-xl border border-current/20 bg-white/70 p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <div className="font-bold">
                        {agendamento.clinica || "Clínica não informada"} — {formatarDataHoraAgendamento(agendamento)}
                      </div>
                      <div className="text-sm">
                        Pet: {agendamento.paciente || "Pendente"} | Tutor: {agendamento.tutor || "Pendente"}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-3 py-1 text-sm font-black uppercase ${
                          prazo.critico ? "bg-red-600 text-white animate-pulse" : "bg-amber-500 text-white"
                        }`}
                      >
                        {prazo.label}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setAgendamentoEditando(agendamento);
                          setSlotSelecionado(null);
                          setModalAberto(true);
                        }}
                        className="rounded-lg border border-current px-3 py-1 text-sm font-bold hover:bg-white"
                      >
                        Abrir reserva
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
