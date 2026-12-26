"use client";

// Seção Animal da janela de novo agendamento.
// Antes ficava dentro de NovoAgendamentoModal.tsx; o texto do bloco e o mesmo.

import { User } from "lucide-react";

import type { PacienteOption, SearchableSelectOption, FormDataAgenda } from "./tipos";
import SearchableSelect from "./SearchableSelect";
import type { Dispatch, SetStateAction } from "react";

type SecaoAnimalProps = {
  permiteSemPacienteTutor: boolean;
  formData: FormDataAgenda;
  handlePacienteChange: (pacienteId: string, pacienteInformado?: PacienteOption | undefined) => void;
  pacienteOptions: SearchableSelectOption[];
  setBuscaPacienteRemota: Dispatch<SetStateAction<string>>;
  buscandoPacientes: boolean;
  carregandoPacientesDoTutor: boolean;
  erroBuscaPaciente: string;
  abrirModalAnimal: () => void;
  tutorSelecionado: string;
};

export default function SecaoAnimal({
  permiteSemPacienteTutor,
  formData,
  handlePacienteChange,
  pacienteOptions,
  setBuscaPacienteRemota,
  buscandoPacientes,
  carregandoPacientesDoTutor,
  erroBuscaPaciente,
  abrirModalAnimal,
  tutorSelecionado,
}: SecaoAnimalProps) {
  return (
    <>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          <User className="w-4 h-4 inline mr-1" />
          {permiteSemPacienteTutor ? "Animal (opcional para reserva)" : "Animal *"}
        </label>
        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-2">
          <SearchableSelect
            value={formData.paciente_id}
            onChange={handlePacienteChange}
            options={pacienteOptions}
            placeholder="Selecione..."
            searchPlaceholder="Buscar animal ou tutor..."
            emptyText={
              formData.tutor_id
                ? "Nenhum animal encontrado para este tutor."
                : "Nenhum animal encontrado."
            }
            selectionHint="Digite para buscar e clique no animal correto. O texto digitado sozinho não seleciona o cadastro."
            clearLabel="Selecione..."
            onSearchChange={setBuscaPacienteRemota}
            isSearching={buscandoPacientes || carregandoPacientesDoTutor}
            searchingText="Buscando animais..."
            searchError={erroBuscaPaciente}
          />
          <button
            type="button"
            onClick={abrirModalAnimal}
            className="fc-appointment-inline-action"
          >
            Novo animal
          </button>
        </div>

        {!formData.paciente_id && !permiteSemPacienteTutor ? (
          <p className="mt-1 text-xs font-medium text-amber-800">
            Nenhum animal cadastrado foi selecionado.
          </p>
        ) : null}

        {tutorSelecionado && (
          <div className="mt-2 flex items-center gap-2 text-sm text-gray-600 bg-blue-50 p-2 rounded-lg">
            <User className="w-4 h-4 text-blue-500" />
            <span className="font-medium">Tutor selecionado:</span>
            <span>{tutorSelecionado}</span>
          </div>
        )}
      </div>
    </>
  );
}
