"use client";

// Seção Clínica da janela de novo agendamento (ou aviso de atendimento domiciliar).
// Antes ficava dentro de NovoAgendamentoModal.tsx; o texto do bloco e o mesmo.

import { Building } from "lucide-react";

import type { SearchableSelectOption, FormDataAgenda } from "./tipos";
import SearchableSelect from "./SearchableSelect";
import type { PedidoAgenda } from "@/lib/whatsapp-pedido-agenda";

type SecaoClinicaProps = {
  atendimentoDomiciliar: boolean;
  formData: FormDataAgenda;
  pedidoWhatsApp: PedidoAgenda | null | undefined;
  isEditando: boolean;
  handleClinicaChange: (clinicaId: string) => void;
  clinicaOptions: SearchableSelectOption[];
  clinicaSelecionadaGeorreferenciada: boolean;
};

export default function SecaoClinica({
  atendimentoDomiciliar,
  formData,
  pedidoWhatsApp,
  isEditando,
  handleClinicaChange,
  clinicaOptions,
  clinicaSelecionadaGeorreferenciada,
}: SecaoClinicaProps) {
  return (
    <>
      {!atendimentoDomiciliar ? (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            <Building className="w-4 h-4 inline mr-1" />
            Clínica
          </label>
          <SearchableSelect
            value={formData.clinica_id}
            disabled={Boolean(pedidoWhatsApp) && !isEditando}
            onChange={handleClinicaChange}
            options={clinicaOptions}
            placeholder="Selecione..."
            searchPlaceholder="Buscar clinica ou endereco..."
            emptyText="Nenhuma clinica encontrada."
            clearLabel="Selecione..."
            showSelectedDescription
          />
          <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
            O modal nao cria mais clinicas rapidamente. Para usar o assistente, selecione uma clinica ja cadastrada e
            com georreferenciamento concluido na tela de Clinicas.
          </div>
          {formData.clinica_id && !clinicaSelecionadaGeorreferenciada && (
            <div className="mt-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              A clinica selecionada ainda nao esta georreferenciada. Corrija o cadastro dela antes de sugerir ou salvar.
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-3 text-sm text-emerald-900">
          Este atendimento sera tratado como domiciliar e usara o endereco do tutor como referencia operacional.
        </div>
      )}
    </>
  );
}
