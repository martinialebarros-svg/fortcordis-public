"use client";

// Janela que pergunta se o atendimento realizado foi em horário comercial ou plantão.
// Antes ficava dentro de app/agenda/page.tsx; o texto do bloco e o mesmo.

import type { Dispatch, SetStateAction } from "react";
import { type AgendaStatus } from "@/lib/agenda-shared-actions";
import { RefreshCw, CheckCircle, Sun, Moon } from "lucide-react";

export type ModalTipoHorarioProps = {
  modalTipoHorario: { id: number; status: AgendaStatus; } | null;
  setTipoHorario: Dispatch<SetStateAction<"comercial" | "plantao">>;
  tipoHorario: "comercial" | "plantao";
  setModalTipoHorario: Dispatch<SetStateAction<{ id: number; status: AgendaStatus; } | null>>;
  confirmarRealizado: () => Promise<void>;
  atualizandoStatus: number | null;
};

export default function ModalTipoHorario({
  modalTipoHorario,
  setTipoHorario,
  tipoHorario,
  setModalTipoHorario,
  confirmarRealizado,
  atualizandoStatus,
}: ModalTipoHorarioProps) {
  return (
    <>
      {modalTipoHorario && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-bold text-gray-900 mb-2">
              Selecionar Tipo de Horário
            </h3>
            <p className="text-gray-600 mb-6">
              Este atendimento foi realizado em qual tipo de horário? Isso afetará o valor calculado na Ordem de Serviço.
            </p>

            <div className="grid grid-cols-2 gap-3 mb-6">
              <button
                onClick={() => setTipoHorario("comercial")}
                className={`p-4 rounded-lg border-2 transition-all flex flex-col items-center gap-2 ${
                  tipoHorario === "comercial" 
                    ? "border-blue-500 bg-blue-50" 
                    : "border-gray-200 hover:border-blue-300"
                }`}
              >
                <Sun className="w-8 h-8 text-amber-500" />
                <span className="font-medium text-gray-900">Comercial</span>
                <span className="text-xs text-gray-500">Seg-Sex 8h-18h</span>
              </button>

              <button
                onClick={() => setTipoHorario("plantao")}
                className={`p-4 rounded-lg border-2 transition-all flex flex-col items-center gap-2 ${
                  tipoHorario === "plantao" 
                    ? "border-blue-500 bg-blue-50" 
                    : "border-gray-200 hover:border-blue-300"
                }`}
              >
                <Moon className="w-8 h-8 text-indigo-500" />
                <span className="font-medium text-gray-900">Plantão</span>
                <span className="text-xs text-gray-500">Fora do horário</span>
              </button>
            </div>

            <div className="flex justify-end gap-3">
              <button
                onClick={() => setModalTipoHorario(null)}
                className="px-4 py-2 text-gray-600 hover:text-gray-900 border border-gray-300 rounded-lg"
              >
                Cancelar
              </button>
              <button
                onClick={confirmarRealizado}
                disabled={atualizandoStatus !== null}
                className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 flex items-center gap-2"
              >
                {atualizandoStatus === modalTipoHorario.id ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle className="w-4 h-4" />
                )}
                Confirmar Realizado
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
