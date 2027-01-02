"use client";

// Janela que pede confirmação antes de excluir um agendamento.
// Antes ficava dentro de app/agenda/page.tsx; o texto do bloco e o mesmo.

import type { Dispatch, SetStateAction } from "react";

export type ModalConfirmarExclusaoProps = {
  confirmando: { id: number; acao: string; } | null;
  setConfirmando: Dispatch<SetStateAction<{ id: number; acao: string; } | null>>;
  excluirAgendamento: (id: number) => Promise<void>;
};

export default function ModalConfirmarExclusao({
  confirmando,
  setConfirmando,
  excluirAgendamento,
}: ModalConfirmarExclusaoProps) {
  return (
    <>
      {confirmando && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-bold text-gray-900 mb-2">
              {confirmando.acao === "excluir" ? "Excluir Agendamento" : "Confirmar Ação"}
            </h3>
            <p className="text-gray-600 mb-6">
              {confirmando.acao === "excluir"
                ? "Tem certeza que deseja excluir este agendamento? Esta ação não pode ser desfeita."
                : "Tem certeza que deseja realizar esta ação?"}
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setConfirmando(null)}
                className="px-4 py-2 text-gray-600 hover:text-gray-900 border border-gray-300 rounded-lg"
              >
                Cancelar
              </button>
              <button
                onClick={() => {
                  if (confirmando.acao === "excluir") {
                    excluirAgendamento(confirmando.id);
                  }
                }}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                Excluir
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
