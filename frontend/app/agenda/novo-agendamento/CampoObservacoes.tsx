"use client";

// Novo agendamento: campo de observações.
// Antes ficava dentro de NovoAgendamentoModal.tsx; o texto do bloco e o mesmo.

import type { FormDataAgenda } from "./tipos";
import type { Dispatch, SetStateAction } from "react";

type CampoObservacoesProps = {
  formData: FormDataAgenda;
  setFormData: Dispatch<SetStateAction<FormDataAgenda>>;
};

export default function CampoObservacoes({ formData, setFormData }: CampoObservacoesProps) {
  return (
    <>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Observações
        </label>
        <textarea
          rows={3}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          placeholder="Observações sobre o agendamento..."
          value={formData.observacoes}
          onChange={(e) => setFormData({...formData, observacoes: e.target.value})}
        />
      </div>
    </>
  );
}
