"use client";

// Novo agendamento: título do assistente de horários e botão de sugerir.
// Antes ficava dentro de NovoAgendamentoModal.tsx; o texto do bloco e o mesmo.

import { Sparkles } from "lucide-react";
import type { PreferenciaAgenda } from "@/lib/agenda-preferencias";


type BarraAssistenteProps = {
  tituloAssistente: string;
  descricaoAssistente: string;
  buscarSugestoesHorario: () => Promise<void>;
  carregandoSugestoes: boolean;
  preferenciaResolvida: { preferencia?: PreferenciaAgenda | undefined; erro?: string | undefined; };
  isEditando: boolean;
  assistenteProntoParaSugerir: boolean;
  rotuloBotaoAssistente: string;
};

export default function BarraAssistente({ tituloAssistente, descricaoAssistente, buscarSugestoesHorario, carregandoSugestoes, preferenciaResolvida, isEditando, assistenteProntoParaSugerir, rotuloBotaoAssistente }: BarraAssistenteProps) {
  return (
    <>
      <div className="fc-appointment-assistant rounded-lg border px-3 py-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1">
            <div className="text-sm font-medium text-blue-900 flex items-center gap-2">
              <Sparkles className="h-4 w-4" />
              {tituloAssistente}
            </div>
            <p className="text-xs text-blue-800">
              {descricaoAssistente}
            </p>
          </div>
          <button
            type="button"
            onClick={buscarSugestoesHorario}
            disabled={carregandoSugestoes || Boolean(preferenciaResolvida.erro) || (!isEditando && !assistenteProntoParaSugerir)}
            className="w-full md:w-auto px-3 py-2 rounded-md bg-blue-600 text-white text-sm hover:bg-blue-700 disabled:opacity-60"
          >
            {rotuloBotaoAssistente}
          </button>
        </div>
      </div>
    </>
  );
}
