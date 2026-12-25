"use client";

// Janela de cadastro rápido do tutor, aberta a partir do novo agendamento.
// Antes ficava dentro de NovoAgendamentoModal.tsx; o texto do bloco e o mesmo.

import { X } from "lucide-react";
import {
  formatarCepVisual,
  formatarCpfVisual,
  formatarTelefoneVisual,
  normalizarCep,
} from "@/lib/atendimento-cadastro";

import TutorIdentificacaoFields from "@/components/TutorIdentificacaoFields";

import type {
  PacienteOption,
  ClinicaOption,
  FormDataAgenda,
  NovoTutorForm,
  TutorPanoramaData,
} from "./tipos";
import { buildInitialTutorForm } from "./utilitarios";
import type { Dispatch, MutableRefObject, SetStateAction } from "react";

type ModalCadastroTutorProps = {
  novoTutor: NovoTutorForm;
  setModalTutorAberto: Dispatch<SetStateAction<boolean>>;
  salvandoTutor: boolean;
  setNovoTutor: Dispatch<SetStateAction<NovoTutorForm>>;
  clinicas: ClinicaOption[];
  formData: FormDataAgenda;
  atendimentoDomiciliar: boolean;
  geocodificarTutorEndereco: () => Promise<void>;
  geocodificandoTutor: boolean;
  ultimoCepConsultadoTutorRef: MutableRefObject<string>;
  consultaCepTutorSequenciaRef: MutableRefObject<number>;
  setConsultandoCepTutor: Dispatch<SetStateAction<boolean>>;
  setStatusEnderecoTutor: Dispatch<SetStateAction<string>>;
  consultarCepTutor: (cepFonte?: string) => Promise<void>;
  statusEnderecoTutor: string;
  consultandoCepTutor: boolean;
  tutorPanorama: TutorPanoramaData | null;
  handlePacienteChange: (pacienteId: string, pacienteInformado?: PacienteOption | undefined) => void;
  salvarNovoTutor: () => Promise<void>;
};

export default function ModalCadastroTutor({
  novoTutor,
  setModalTutorAberto,
  salvandoTutor,
  setNovoTutor,
  clinicas,
  formData,
  atendimentoDomiciliar,
  geocodificarTutorEndereco,
  geocodificandoTutor,
  ultimoCepConsultadoTutorRef,
  consultaCepTutorSequenciaRef,
  setConsultandoCepTutor,
  setStatusEnderecoTutor,
  consultarCepTutor,
  statusEnderecoTutor,
  consultandoCepTutor,
  tutorPanorama,
  handlePacienteChange,
  salvarNovoTutor,
}: ModalCadastroTutorProps) {
  return (
    <>
      <div className="fc-appointment-submodal-backdrop fixed inset-0 z-[60] flex items-center justify-center p-4">
        <div className="fc-appointment-submodal w-full max-w-3xl" role="dialog" aria-modal="true" aria-labelledby="fc-tutor-modal-title">
          <div className="fc-appointment-submodal-header flex items-center justify-between px-5 py-4">
            <h3 className="text-lg font-semibold text-gray-900">
              <span id="fc-tutor-modal-title">
              {novoTutor.id ? "Cadastro do Tutor" : "Cadastrar Tutor"}
              </span>
            </h3>
            <button
              type="button"
              onClick={() => setModalTutorAberto(false)}
              className="fc-appointment-submodal-close"
              disabled={salvandoTutor}
              aria-label="Fechar cadastro do tutor"
              title="Fechar"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="fc-appointment-submodal-body space-y-3 px-5 py-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nome *</label>
                <input
                  type="text"
                  value={novoTutor.nome}
                  onChange={(e) => setNovoTutor((prev) => ({ ...prev, nome: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="Nome do tutor"
                />
              </div>
              <TutorIdentificacaoFields value={novoTutor} onChange={(value) => setNovoTutor((prev) => ({ ...prev, ...value }))} />
              {!novoTutor.id && <p className="col-span-full text-sm text-slate-600">Pode informar só o primeiro nome. O cadastro ficará pendente para complementar no atendimento; nomes iguais continuam separados.</p>}
              {novoTutor.id && <button type="button" disabled={salvandoTutor}
                className="col-span-full rounded-lg border px-3 py-2 text-sm text-blue-700"
                onClick={() => setNovoTutor({ ...buildInitialTutorForm(), nome: novoTutor.nome,
                  origem_cadastro: clinicas.find((c) => String(c.id) === formData.clinica_id)?.nome || "" })}>
                Criar outra pessoa com este nome
              </button>}

              <details className="col-span-full" open={Boolean(novoTutor.id)}>
                <summary className="cursor-pointer text-sm font-medium text-blue-700">Contato e documento — preencher se disponíveis</summary>
                <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">CPF</label>
                <input
                  type="text"
                  value={novoTutor.cpf}
                  inputMode="numeric"
                  maxLength={14}
                  onChange={(e) => setNovoTutor((prev) => ({ ...prev, cpf: formatarCpfVisual(e.target.value) }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="000.000.000-00"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Telefone</label>
                <input
                  type="text"
                  value={novoTutor.telefone}
                  inputMode="tel"
                  maxLength={15}
                  onChange={(e) => setNovoTutor((prev) => ({ ...prev, telefone: formatarTelefoneVisual(e.target.value) }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="(00) 00000-0000"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">WhatsApp</label>
                <input
                  type="text"
                  value={novoTutor.whatsapp}
                  inputMode="tel"
                  maxLength={15}
                  onChange={(e) => setNovoTutor((prev) => ({ ...prev, whatsapp: formatarTelefoneVisual(e.target.value) }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="(00) 00000-0000"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input
                  type="email"
                  value={novoTutor.email}
                  onChange={(e) => setNovoTutor((prev) => ({ ...prev, email: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="email@exemplo.com"
                />
              </div>
                </div>
              </details>
            </div>

            <details open={atendimentoDomiciliar || Boolean(novoTutor.id)} className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3">
              <summary className="cursor-pointer text-sm font-medium text-slate-700">Endereço — necessário para atendimento domiciliar</summary>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-slate-900">Endereco do tutor</div>
                  <div className="text-xs text-slate-500">
                    O agendamento domiciliar depende do endereco georreferenciado pela API Google.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={geocodificarTutorEndereco}
                  disabled={geocodificandoTutor}
                  className="px-3 py-1.5 rounded-md border border-blue-200 text-blue-700 text-xs hover:bg-blue-50 disabled:opacity-60"
                >
                  {geocodificandoTutor ? "Georreferenciando..." : "Georreferenciar endereco"}
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">CEP</label>
                  <input
                    type="text"
                    value={novoTutor.cep}
                    inputMode="numeric"
                    maxLength={9}
                    onChange={(e) => {
                      const valor = formatarCepVisual(e.target.value);
                      const cepAtual = normalizarCep(valor);
                      const cepAnterior = normalizarCep(novoTutor.cep);
                      const mudouCep = cepAtual !== cepAnterior;

                      if (mudouCep) {
                        ultimoCepConsultadoTutorRef.current = "";
                        consultaCepTutorSequenciaRef.current += 1;
                        setConsultandoCepTutor(false);
                        setStatusEnderecoTutor("");
                      }

                      setNovoTutor((prev) => ({
                        ...prev,
                        cep: valor,
                        ...(mudouCep
                          ? {
                              latitude: null,
                              longitude: null,
                              place_id: "",
                              endereco_normalizado: "",
                            }
                          : {}),
                      }));

                      if (cepAtual.length === 8) {
                        void consultarCepTutor(valor);
                      }
                    }}
                    onBlur={() => {
                      if (normalizarCep(novoTutor.cep).length === 8) {
                        void consultarCepTutor();
                      }
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="00000-000"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Bairro</label>
                  <input
                    type="text"
                    value={novoTutor.bairro}
                    onChange={(e) => setNovoTutor((prev) => ({ ...prev, bairro: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="Bairro"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Endereco</label>
                  <input
                    type="text"
                    value={novoTutor.endereco}
                    onChange={(e) => setNovoTutor((prev) => ({ ...prev, endereco: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="Rua / Avenida"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Numero</label>
                  <input
                    type="text"
                    value={novoTutor.numero}
                    onChange={(e) => setNovoTutor((prev) => ({ ...prev, numero: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="123"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Complemento</label>
                  <input
                    type="text"
                    value={novoTutor.complemento}
                    onChange={(e) => setNovoTutor((prev) => ({ ...prev, complemento: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="Apto, bloco, sala"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Cidade</label>
                  <input
                    type="text"
                    value={novoTutor.cidade}
                    onChange={(e) => setNovoTutor((prev) => ({ ...prev, cidade: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="Cidade"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">UF</label>
                  <input
                    type="text"
                    value={novoTutor.estado}
                    onChange={(e) => setNovoTutor((prev) => ({ ...prev, estado: e.target.value.toUpperCase().slice(0, 2) }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="CE"
                  />
                </div>
              </div>
              {statusEnderecoTutor && (
                <div className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700">
                  {consultandoCepTutor ? "Consultando CEP..." : statusEnderecoTutor}
                </div>
              )}
              {(novoTutor.latitude !== null || novoTutor.longitude !== null) && (
                <div className="text-xs text-slate-500">
                  Lat/Lng: {novoTutor.latitude ?? "-"}, {novoTutor.longitude ?? "-"}
                  {novoTutor.endereco_normalizado ? ` - ${novoTutor.endereco_normalizado}` : ""}
                </div>
              )}
            </details>

            {tutorPanorama?.tutor?.id && String(tutorPanorama.tutor.id) === String(novoTutor.id || "") && (
              <div className="rounded-lg border border-slate-200 p-4">
                <div className="text-sm font-semibold text-slate-900">Panorama dos animais do tutor</div>
                <div className="mt-1 text-xs text-slate-500">
                  {Number(tutorPanorama.resumo?.total_pets || tutorPanorama.pets.length || 0)} pet(s) vinculado(s)
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {tutorPanorama.pets.length > 0 ? (
                    tutorPanorama.pets.map((pet) => (
                      <button
                        key={pet.id}
                        type="button"
                        onClick={() => {
                          handlePacienteChange(String(pet.id));
                          setModalTutorAberto(false);
                        }}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs text-slate-700 hover:border-blue-300 hover:bg-blue-50"
                      >
                        <div className="font-semibold">{pet.nome}</div>
                        <div className="mt-0.5 opacity-80">
                          {[pet.especie, pet.raca].filter(Boolean).join(" - ") || "Sem detalhes"}
                        </div>
                      </button>
                    ))
                  ) : (
                    <div className="text-xs text-slate-500">Nenhum pet vinculado ainda.</div>
                  )}
                </div>
              </div>
            )}
          </div>
          <div className="fc-appointment-submodal-footer flex justify-end gap-2 px-5 py-4">
            <button
              type="button"
              onClick={() => setModalTutorAberto(false)}
              className="fc-appointment-button-secondary"
              disabled={salvandoTutor}
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => void salvarNovoTutor()}
              className="fc-appointment-button-primary"
              disabled={salvandoTutor}
            >
              {salvandoTutor ? "Salvando..." : novoTutor.id ? "Salvar Tutor" : "Criar Tutor"}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
