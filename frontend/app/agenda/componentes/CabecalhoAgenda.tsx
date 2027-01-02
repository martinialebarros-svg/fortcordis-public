"use client";

// Cabeçalho da agenda: título e botões de calendário completo e novo agendamento.
// Antes ficava dentro de app/agenda/page.tsx; o texto do bloco e o mesmo.

import type { Dispatch, SetStateAction } from "react";
import { Calendar, Plus } from "lucide-react";
import type { Agendamento } from "../tipos";

export type CabecalhoAgendaProps = {
  abrirAgendaFullCalendar: () => void;
  setAgendamentoEditando: Dispatch<SetStateAction<Agendamento | null>>;
  setSlotSelecionado: Dispatch<SetStateAction<{ data: string; hora: string; } | null>>;
  setModalAberto: Dispatch<SetStateAction<boolean>>;
};

export default function CabecalhoAgenda({
  abrirAgendaFullCalendar,
  setAgendamentoEditando,
  setSlotSelecionado,
  setModalAberto,
}: CabecalhoAgendaProps) {
  return (
    <>
      <div className="fc-agenda-header">
        <div>
          <span className="fc-agenda-kicker">
            <Calendar className="h-4 w-4" />
            Central de agenda
          </span>
          <h1>Fluxo clínico</h1>
          <p>Organize horários, deslocamentos e etapas do atendimento em uma única visão.</p>
        </div>
        <div className="fc-agenda-header-actions">
          <button
            type="button"
            onClick={abrirAgendaFullCalendar}
            className="fc-agenda-button-secondary"
          >
            <Calendar className="h-4 w-4" />
            Calendário completo
          </button>
          <button
            onClick={() => {
              setAgendamentoEditando(null);
              setSlotSelecionado(null);
              setModalAberto(true);
            }}
            className="fc-agenda-button-primary"
          >
            <Plus className="w-4 h-4" />
            Novo Agendamento
          </button>
        </div>
      </div>
    </>
  );
}
