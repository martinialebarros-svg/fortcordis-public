"use client";

// Seção Tutor da janela de novo agendamento: busca, panorama e pets do tutor.
// Antes ficava dentro de NovoAgendamentoModal.tsx; o texto do bloco e o mesmo.

import { User } from "lucide-react";

import type {
  PacienteOption,
  SearchableSelectOption,
  FormDataAgenda,
  TutorPanoramaData,
} from "./tipos";
import { tutorTemGeorreferenciamento, resumoEnderecoTutor } from "./utilitarios";
import SearchableSelect from "./SearchableSelect";
import type { Dispatch, SetStateAction } from "react";
import type { TutorPanoramaPet } from "./tipos";

type SecaoTutorProps = {
  permiteSemPacienteTutor: boolean;
  formData: FormDataAgenda;
  handleTutorChange: (tutorId: string) => void;
  tutorOptions: SearchableSelectOption[];
  setBuscaTutorRemota: Dispatch<SetStateAction<string>>;
  buscandoTutores: boolean;
  abrirModalTutor: () => void;
  carregandoTutorPanorama: boolean;
  tutorPanorama: TutorPanoramaData | null;
  petsAtivosDoTutor: TutorPanoramaPet[];
  abrirModalAnimal: () => void;
  handlePacienteChange: (pacienteId: string, pacienteInformado?: PacienteOption | undefined) => void;
  atendimentoDomiciliar: boolean;
  tutorSelecionadoGeorreferenciado: boolean;
};

export default function SecaoTutor({
  permiteSemPacienteTutor,
  formData,
  handleTutorChange,
  tutorOptions,
  setBuscaTutorRemota,
  buscandoTutores,
  abrirModalTutor,
  carregandoTutorPanorama,
  tutorPanorama,
  petsAtivosDoTutor,
  abrirModalAnimal,
  handlePacienteChange,
  atendimentoDomiciliar,
  tutorSelecionadoGeorreferenciado,
}: SecaoTutorProps) {
  return (
    <>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          <User className="w-4 h-4 inline mr-1" />
          Tutor {permiteSemPacienteTutor ? "(opcional para reserva)" : "*"}
        </label>
        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-2">
          <SearchableSelect
            value={formData.tutor_id}
            onChange={handleTutorChange}
            options={tutorOptions}
            placeholder="Selecione..."
            searchPlaceholder="Buscar tutor por nome ou telefone..."
            emptyText="Nenhum tutor encontrado."
            selectionHint="Digite para buscar e clique no tutor correto. O texto digitado sozinho não seleciona o cadastro."
            clearLabel="Selecione..."
            onSearchChange={setBuscaTutorRemota}
            isSearching={buscandoTutores}
            searchingText="Buscando tutores..."
          />
          <button
            type="button"
            onClick={abrirModalTutor}
            className="fc-appointment-inline-action"
          >
            {formData.tutor_id ? "Ver tutor" : "Novo tutor"}
          </button>
        </div>
        {!formData.tutor_id && !permiteSemPacienteTutor ? (
          <p className="mt-1 text-xs font-medium text-amber-800">
            Nenhum tutor cadastrado foi selecionado.
          </p>
        ) : null}
        {formData.tutor_id && (
          <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
            {carregandoTutorPanorama ? (
              <div className="text-sm text-slate-600">Carregando panorama do tutor...</div>
            ) : tutorPanorama?.tutor && String(tutorPanorama.tutor.id) === formData.tutor_id ? (
              <div className="space-y-3">
                <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{tutorPanorama.tutor.nome}</div>
                    <div className="text-xs text-slate-600">
                      {[tutorPanorama.tutor.telefone, tutorPanorama.tutor.email].filter(Boolean).join(" - ") || "Contato ainda incompleto"}
                    </div>
                    <div className="mt-1 text-xs text-slate-500">
                      {resumoEnderecoTutor(tutorPanorama.tutor) || "Endereco do tutor ainda nao preenchido."}
                    </div>
                  </div>
                  <span
                    className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                      tutorTemGeorreferenciamento(tutorPanorama.tutor)
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {tutorTemGeorreferenciamento(tutorPanorama.tutor) ? "Endereco georreferenciado" : "Endereco pendente"}
                  </span>
                </div>

                <div className="rounded-md border border-slate-200 bg-white p-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-medium text-slate-900">
                        Animais ativos vinculados: {petsAtivosDoTutor.length}
                      </div>
                      <div className="text-xs text-slate-500">
                        Selecione um pet existente ou cadastre outro a partir deste tutor.
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={abrirModalAnimal}
                      className="px-3 py-1.5 rounded-md border border-blue-200 text-blue-700 text-xs hover:bg-blue-50"
                    >
                      Adicionar pet
                    </button>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {petsAtivosDoTutor.length > 0 ? (
                      petsAtivosDoTutor.map((pet) => {
                        const selecionado = String(pet.id) === formData.paciente_id;
                        const descricao = [pet.especie, pet.raca].filter(Boolean).join(" - ");
                        return (
                          <button
                            key={pet.id}
                            type="button"
                            onClick={() => handlePacienteChange(String(pet.id), {
                              id: pet.id,
                              nome: pet.nome,
                              tutor_id: tutorPanorama.tutor.id,
                              tutor: tutorPanorama.tutor.nome,
                              especie: pet.especie || "",
                              raca: pet.raca || "",
                            })}
                            className={`rounded-lg border px-3 py-2 text-left text-xs ${
                              selecionado
                                ? "border-blue-300 bg-blue-50 text-blue-900"
                                : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                            }`}
                          >
                            <div className="font-semibold">{pet.nome}</div>
                            {descricao ? <div className="mt-0.5 text-[11px] opacity-80">{descricao}</div> : null}
                          </button>
                        );
                      })
                    ) : (
                      <div className="text-xs text-slate-500">Este tutor ainda nao tem pets vinculados.</div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-sm text-slate-600">Selecione um tutor para ver os animais vinculados.</div>
            )}
          </div>
        )}
        {atendimentoDomiciliar && formData.tutor_id && !tutorSelecionadoGeorreferenciado && (
          <div className="mt-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            O tutor selecionado ainda nao possui endereco georreferenciado. Abra o cadastro do tutor e conclua o georreferenciamento antes de salvar.
          </div>
        )}
      </div>
    </>
  );
}
