"use client";

// Novo agendamento: campos de data e hora.
// Antes ficava dentro de NovoAgendamentoModal.tsx; o texto do bloco e o mesmo.

import { Calendar, Clock } from "lucide-react";

import type { FormDataAgenda } from "./tipos";
import type { Dispatch, SetStateAction } from "react";

type CamposDataHoraProps = {
  formData: FormDataAgenda;
  handleDataChange: (data: string) => void;
  bloquearDataManual: boolean;
  setFormData: Dispatch<SetStateAction<FormDataAgenda>>;
  bloquearHoraManual: boolean;
};

export default function CamposDataHora({ formData, handleDataChange, bloquearDataManual, setFormData, bloquearHoraManual }: CamposDataHoraProps) {
  return (
    <>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            <Calendar className="w-4 h-4 inline mr-1" />
            Data *
          </label>
          <input
            type="date"
            required
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            value={formData.data}
            onChange={(e) => handleDataChange(e.target.value)}
            disabled={bloquearDataManual}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            <Clock className="w-4 h-4 inline mr-1" />
            Hora *
          </label>
          <input
            type="time"
            required
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            value={formData.hora}
            onChange={(e) => setFormData({...formData, hora: e.target.value})}
            disabled={bloquearHoraManual}
          />
        </div>
      </div>
    </>
  );
}
