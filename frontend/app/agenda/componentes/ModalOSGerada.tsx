"use client";

// Janela que avisa que a ordem de serviço foi gerada.
// Antes ficava dentro de app/agenda/page.tsx; o texto do bloco e o mesmo.

import type { Dispatch, SetStateAction } from "react";
import { FileText } from "lucide-react";

export type ModalOSGeradaProps = {
  osGerada: { numero_os: string; valor_final: number; } | null;
  setOsGerada: Dispatch<SetStateAction<{ numero_os: string; valor_final: number; } | null>>;
};

export default function ModalOSGerada({
  osGerada,
  setOsGerada,
}: ModalOSGeradaProps) {
  return (
    <>
      {osGerada && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center">
                <FileText className="w-6 h-6 text-emerald-600" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">
                  Ordem de Serviço Gerada!
                </h3>
                <p className="text-sm text-gray-500">Nº {osGerada.numero_os}</p>
              </div>
            </div>

            <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 mb-6">
              <p className="text-sm text-emerald-800">
                <span className="font-medium">Valor Final:</span>{" "}
                {new Intl.NumberFormat('pt-BR', {
                  style: 'currency',
                  currency: 'BRL'
                }).format(osGerada.valor_final)}
              </p>
              <p className="text-xs text-emerald-600 mt-1">
                Baseado na tabela de preços da clínica e tipo de horário selecionado.
              </p>
            </div>

            <div className="flex justify-end">
              <button
                onClick={() => setOsGerada(null)}
                className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
