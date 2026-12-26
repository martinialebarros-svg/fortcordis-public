"use client";

// Janela de cadastro rápido do animal, com a gestão de raças.
// Antes ficava dentro de NovoAgendamentoModal.tsx; o texto do bloco e o mesmo.

import { PatientAgeFields } from "@/components/pacientes/PatientAgeFields";
import { X, Pencil, Plus, Trash2 } from "lucide-react";

import type { TutorOption, NovoAnimalForm } from "./tipos";
import type { Dispatch, SetStateAction } from "react";
import type { RacaCatalogoItem } from "@/lib/racas";

type ModalCadastroAnimalProps = {
  setModalAnimalAberto: Dispatch<SetStateAction<boolean>>;
  salvandoAnimal: boolean;
  novoAnimal: NovoAnimalForm;
  setNovoAnimal: Dispatch<SetStateAction<NovoAnimalForm>>;
  tutores: TutorOption[];
  setNovaRaca: Dispatch<SetStateAction<string>>;
  setRacaEmEdicaoId: Dispatch<SetStateAction<string>>;
  setNomeRacaEmEdicao: Dispatch<SetStateAction<string>>;
  opcoesRacaAnimal: string[];
  setGestaoRacasAberta: Dispatch<SetStateAction<boolean>>;
  gestaoRacasAberta: boolean;
  novaRaca: string;
  cadastrarRacaAnimal: () => void;
  racaEmEdicaoId: string;
  nomeRacaEmEdicao: string;
  salvarEdicaoRacaAnimal: () => void;
  racaSelecionadaNoCatalogo: RacaCatalogoItem | undefined;
  iniciarEdicaoRacaAnimal: () => void;
  excluirRacaAnimal: () => Promise<void>;
  salvarNovoAnimal: () => Promise<void>;
};

export default function ModalCadastroAnimal({
  setModalAnimalAberto,
  salvandoAnimal,
  novoAnimal,
  setNovoAnimal,
  tutores,
  setNovaRaca,
  setRacaEmEdicaoId,
  setNomeRacaEmEdicao,
  opcoesRacaAnimal,
  setGestaoRacasAberta,
  gestaoRacasAberta,
  novaRaca,
  cadastrarRacaAnimal,
  racaEmEdicaoId,
  nomeRacaEmEdicao,
  salvarEdicaoRacaAnimal,
  racaSelecionadaNoCatalogo,
  iniciarEdicaoRacaAnimal,
  excluirRacaAnimal,
  salvarNovoAnimal,
}: ModalCadastroAnimalProps) {
  return (
    <>
      <div className="fc-appointment-submodal-backdrop fixed inset-0 z-[60] flex items-center justify-center p-4">
        <div className="fc-appointment-submodal w-full max-w-2xl" role="dialog" aria-modal="true" aria-labelledby="fc-animal-modal-title">
          <div className="fc-appointment-submodal-header flex items-center justify-between px-5 py-4">
            <h3 id="fc-animal-modal-title" className="text-lg font-semibold text-gray-900">Cadastrar Animal</h3>
            <button
              type="button"
              onClick={() => setModalAnimalAberto(false)}
              className="fc-appointment-submodal-close"
              disabled={salvandoAnimal}
              aria-label="Fechar cadastro do animal"
              title="Fechar"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="fc-appointment-submodal-body space-y-3 px-5 py-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tutor *</label>
              <select
                value={novoAnimal.tutor_id}
                onChange={(e) => setNovoAnimal((prev) => ({ ...prev, tutor_id: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Selecione...</option>
                {tutores.map((tutor) => (
                  <option key={tutor.id} value={tutor.id.toString()}>
                    {tutor.nome} #{tutor.id}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nome do Animal *</label>
                <input
                  type="text"
                  value={novoAnimal.nome}
                  onChange={(e) => setNovoAnimal((prev) => ({ ...prev, nome: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="Nome do animal"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Especie</label>
                <select
                  value={novoAnimal.especie}
                  onChange={(e) => {
                    setNovoAnimal((prev) => ({ ...prev, especie: e.target.value, raca: "" }));
                    setNovaRaca("");
                    setRacaEmEdicaoId("");
                    setNomeRacaEmEdicao("");
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Não informada</option>
                  {["Canina", "Felina", "Equina", "Outra"].map((especie) => (
                    <option key={especie} value={especie}>
                      {especie}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Raça</label>
                <select
                  value={novoAnimal.raca}
                  onChange={(e) => setNovoAnimal((prev) => ({ ...prev, raca: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Selecione...</option>
                  {opcoesRacaAnimal.map((raca) => (
                    <option key={raca} value={raca}>
                      {raca}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setGestaoRacasAberta((aberta) => !aberta)}
                  className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-900"
                  aria-expanded={gestaoRacasAberta}
                >
                  <Pencil className="h-3.5 w-3.5" />
                  {gestaoRacasAberta ? "Fechar gestão de raças" : "Cadastrar ou gerenciar raças"}
                </button>

                {gestaoRacasAberta && (
                  <div className="mt-2 space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <p className="text-xs text-slate-600">
                      Catálogo de raças {novoAnimal.especie.toLowerCase()}, em ordem alfabética.
                    </p>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={novaRaca}
                        onChange={(e) => setNovaRaca(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            cadastrarRacaAnimal();
                          }
                        }}
                        className="min-w-0 flex-1 px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        placeholder="Nova raça"
                      />
                      <button
                        type="button"
                        onClick={cadastrarRacaAnimal}
                        disabled={!novaRaca.trim()}
                        className="inline-flex items-center gap-1 rounded-lg border border-blue-200 px-3 py-1.5 text-sm font-medium text-blue-700 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Cadastrar
                      </button>
                    </div>

                    {racaEmEdicaoId ? (
                      <div className="space-y-2 rounded-md border border-blue-100 bg-white p-2">
                        <label className="block text-xs font-medium text-slate-700" htmlFor="fc-raca-em-edicao">
                          Editar raça
                        </label>
                        <div className="flex gap-2">
                          <input
                            id="fc-raca-em-edicao"
                            type="text"
                            value={nomeRacaEmEdicao}
                            onChange={(e) => setNomeRacaEmEdicao(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                salvarEdicaoRacaAnimal();
                              }
                            }}
                            className="min-w-0 flex-1 px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                          />
                          <button
                            type="button"
                            onClick={salvarEdicaoRacaAnimal}
                            disabled={!nomeRacaEmEdicao.trim()}
                            className="rounded-lg bg-blue-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            Salvar
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setRacaEmEdicaoId("");
                              setNomeRacaEmEdicao("");
                            }}
                            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
                          >
                            Cancelar
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="mr-auto text-xs text-slate-600">
                          {racaSelecionadaNoCatalogo
                            ? `Selecionada: ${racaSelecionadaNoCatalogo.nome}`
                            : "Selecione uma raça acima para editar ou excluir."}
                        </span>
                        <button
                          type="button"
                          onClick={iniciarEdicaoRacaAnimal}
                          disabled={!racaSelecionadaNoCatalogo}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => void excluirRacaAnimal()}
                          disabled={!racaSelecionadaNoCatalogo}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Excluir
                        </button>
                      </div>
                    )}

                    <p className="text-xs text-slate-500">
                      Alterações no catálogo não modificam a raça de animais já cadastrados.
                    </p>
                  </div>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Sexo</label>
                <select
                  value={novoAnimal.sexo}
                  onChange={(e) => setNovoAnimal((prev) => ({ ...prev, sexo: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Não informado</option>
                  {["Macho", "Femea"].map((sexo) => (
                    <option key={sexo} value={sexo}>
                      {sexo}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Peso (kg)</label>
                <input
                  type="text"
                  value={novoAnimal.peso_kg}
                  onChange={(e) => setNovoAnimal((prev) => ({ ...prev, peso_kg: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="Ex: 12.5"
                />
              </div>
              <PatientAgeFields value={novoAnimal} onChange={(patch) => setNovoAnimal((prev) => ({ ...prev, ...patch }))} />
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Microchip</label>
                <input
                  type="text"
                  value={novoAnimal.microchip}
                  onChange={(e) => setNovoAnimal((prev) => ({ ...prev, microchip: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="Codigo"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Observacoes</label>
              <textarea
                rows={3}
                value={novoAnimal.observacoes}
                onChange={(e) => setNovoAnimal((prev) => ({ ...prev, observacoes: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="Informacoes adicionais"
              />
            </div>
          </div>
          <div className="fc-appointment-submodal-footer flex justify-end gap-2 px-5 py-4">
            <button
              type="button"
              onClick={() => setModalAnimalAberto(false)}
              className="fc-appointment-button-secondary"
              disabled={salvandoAnimal}
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={salvarNovoAnimal}
              className="fc-appointment-button-primary"
              disabled={salvandoAnimal}
            >
              {salvandoAnimal ? "Salvando..." : "Salvar Animal"}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
