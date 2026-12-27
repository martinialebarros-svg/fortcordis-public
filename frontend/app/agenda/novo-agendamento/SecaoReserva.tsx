"use client";

// Novo agendamento: reserva provisória e destinatário da mensagem no WhatsApp.
// Antes ficava dentro de NovoAgendamentoModal.tsx; o texto do bloco e o mesmo.

import { Pencil, Plus, Trash2 } from "lucide-react";
import {
  criarPrazoPadraoReserva,
  criarPrazoReservaPorHoras,
  formatarPrazoReserva,
} from "@/lib/agenda-reserva-manual";
import { formatarWhatsAppVisual } from "@/lib/clinica-whatsapp";

import type { FormDataAgenda } from "./tipos";
import type { Dispatch, SetStateAction } from "react";
import type { PedidoAgenda } from "@/lib/whatsapp-pedido-agenda";

type SecaoReservaProps = {
  pedidoWhatsApp: PedidoAgenda | null | undefined;
  isEditando: boolean;
  formData: FormDataAgenda;
  setFormData: Dispatch<SetStateAction<FormDataAgenda>>;
  atendimentoDomiciliar: boolean;
  nomeClinicaReservaManual: string;
  nomeTutorReservaManual: string;
  destinatarioMensagemNome: string;
  destinatarioMensagemTelefones: string[];
  editandoWhatsappDestinatario: boolean;
  iniciarEdicaoWhatsappDestinatario: () => void;
  whatsappsDestinatarioEdicao: string[];
  atualizarWhatsappDestinatarioEdicao: (indice: number, valor: string) => void;
  removerWhatsappClinicaEdicao: (indice: number) => void;
  adicionarWhatsappClinicaEdicao: () => void;
  cancelarEdicaoWhatsappDestinatario: () => void;
  salvandoWhatsappDestinatario: boolean;
  salvarWhatsappDestinatario: () => Promise<void>;
};

export default function SecaoReserva({ pedidoWhatsApp, isEditando, formData, setFormData, atendimentoDomiciliar, nomeClinicaReservaManual, nomeTutorReservaManual, destinatarioMensagemNome, destinatarioMensagemTelefones, editandoWhatsappDestinatario, iniciarEdicaoWhatsappDestinatario, whatsappsDestinatarioEdicao, atualizarWhatsappDestinatarioEdicao, removerWhatsappClinicaEdicao, adicionarWhatsappClinicaEdicao, cancelarEdicaoWhatsappDestinatario, salvandoWhatsappDestinatario, salvarWhatsappDestinatario }: SecaoReservaProps) {
  return (
    <>
      {!pedidoWhatsApp && (!isEditando || formData.marcar_como_reserva) && (
        <div className="space-y-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-3 text-sm text-amber-900">
          {!isEditando && (
            <label className="flex items-start gap-2">
              <input
                type="checkbox"
                checked={formData.marcar_como_reserva}
                onChange={(event) => {
                  const marcada = event.target.checked;
                  setFormData((prev) => ({
                    ...prev,
                    marcar_como_reserva: marcada,
                    reserva_prazo_horas: marcada ? "3" : prev.reserva_prazo_horas,
                    reserva_prazo_confirmacao: marcada
                      ? criarPrazoPadraoReserva()
                      : prev.reserva_prazo_confirmacao,
                  }));
                }}
                className="mt-0.5 h-4 w-4 rounded border-amber-300 text-amber-600 focus:ring-amber-500"
              />
              <span>
                Marcar como <strong>reserva de horário</strong> (bloqueia o slot como pendente de confirmação).
              </span>
            </label>
          )}

          <div className={isEditando ? "space-y-3" : "space-y-3 border-t border-amber-200 pt-3"}>
            <div>
              <div className="mb-1 block text-xs font-semibold uppercase tracking-wide text-amber-800">
                Mensagem {isEditando ? "de confirmação" : "após salvar"}
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <label
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2 transition ${
                    formData.reserva_destinatario_manual === "clinica"
                      ? "border-amber-500 bg-white"
                      : "border-amber-200 bg-amber-50/50"
                  } ${atendimentoDomiciliar || !formData.clinica_id ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}
                >
                  <input
                    type="radio"
                    name="reserva_destinatario_manual"
                    value="clinica"
                    checked={formData.reserva_destinatario_manual === "clinica"}
                    disabled={atendimentoDomiciliar || !formData.clinica_id}
                    onChange={() => setFormData((prev) => ({ ...prev, reserva_destinatario_manual: "clinica" }))}
                    className="h-4 w-4 border-amber-300 text-amber-600 focus:ring-amber-500"
                  />
                  <span className="min-w-0">
                    <span className="block font-semibold">Clínica</span>
                    <span className="block truncate text-xs text-amber-800">
                      {nomeClinicaReservaManual || "Selecione uma clínica"}
                    </span>
                  </span>
                </label>

                <label
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2 transition ${
                    formData.reserva_destinatario_manual === "tutor"
                      ? "border-amber-500 bg-white"
                      : "border-amber-200 bg-amber-50/50"
                  } ${!formData.tutor_id ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}
                >
                  <input
                    type="radio"
                    name="reserva_destinatario_manual"
                    value="tutor"
                    checked={formData.reserva_destinatario_manual === "tutor"}
                    disabled={!formData.tutor_id}
                    onChange={() => setFormData((prev) => ({ ...prev, reserva_destinatario_manual: "tutor" }))}
                    className="h-4 w-4 border-amber-300 text-amber-600 focus:ring-amber-500"
                  />
                  <span className="min-w-0">
                    <span className="block font-semibold">Tutor/cliente</span>
                    <span className="block truncate text-xs text-amber-800">
                      {nomeTutorReservaManual || "Selecione um tutor"}
                    </span>
                  </span>
                </label>
              </div>
            </div>

            {!isEditando && (
              formData.marcar_como_reserva ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="fc-reserva-prazo-horas" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-amber-800">
                      Prazo para confirmação
                    </label>
                    <div className="flex max-w-xs overflow-hidden rounded-lg border border-amber-300 bg-white focus-within:border-amber-500 focus-within:ring-2 focus-within:ring-amber-200">
                      <input
                        id="fc-reserva-prazo-horas"
                        type="number"
                        required
                        min="0.5"
                        max="72"
                        step="0.5"
                        inputMode="decimal"
                        value={formData.reserva_prazo_horas}
                        onChange={(event) => {
                          const valor = event.target.value;
                          const horas = Number(valor);
                          setFormData((prev) => ({
                            ...prev,
                            reserva_prazo_horas: valor,
                            reserva_prazo_confirmacao:
                              Number.isFinite(horas) && horas >= 0.5 && horas <= 72
                                ? criarPrazoReservaPorHoras(horas)
                                : prev.reserva_prazo_confirmacao,
                          }));
                        }}
                        className="min-w-0 flex-1 border-0 px-3 py-2 text-gray-900 outline-none"
                      />
                      <span className="flex items-center border-l border-amber-200 bg-amber-50 px-3 font-medium text-amber-800">
                        horas
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-amber-800">
                      O padrão é 3 horas; ajuste conforme o combinado com o cliente.
                    </div>
                  </div>
                  <div>
                    <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-amber-800">
                      Confirmar até
                    </div>
                    <div className="rounded-lg border border-amber-200 bg-white/80 px-3 py-2 font-medium text-gray-900">
                      {formatarPrazoReserva(formData.reserva_prazo_confirmacao)}
                    </div>
                    <div className="mt-1 text-xs text-amber-800">
                      O prazo precisa ser anterior ao horário reservado.
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                  Depois de salvar, o sistema mostrará o botão para avisar que o horário solicitado foi agendado.
                </div>
              )
            )}

            <div className="rounded-lg border border-amber-200 bg-white/70 px-3 py-3 text-xs text-amber-900">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  Contato atual: <strong>{destinatarioMensagemNome || "não selecionado"}</strong>
                  {destinatarioMensagemTelefones.length > 0
                    ? ` — ${destinatarioMensagemTelefones.map(formatarWhatsAppVisual).join(" / ")}`
                    : " — sem WhatsApp cadastrado"}.
                </div>
                {!editandoWhatsappDestinatario ? (
                  <button
                    type="button"
                    onClick={iniciarEdicaoWhatsappDestinatario}
                    disabled={
                      formData.reserva_destinatario_manual === "clinica"
                        ? !formData.clinica_id
                        : !formData.tutor_id
                    }
                    className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-white px-2.5 py-1.5 font-semibold text-amber-900 transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    {destinatarioMensagemTelefones.length > 0 ? "Editar WhatsApp" : "Adicionar WhatsApp"}
                  </button>
                ) : null}
              </div>

              {editandoWhatsappDestinatario ? (
                <div className="mt-3 rounded-lg border border-amber-200 bg-white p-3">
                  <div className="space-y-2">
                    {whatsappsDestinatarioEdicao.map((telefone, indice) => (
                      <div key={`whatsapp-destinatario-${indice}`} className="flex items-end gap-2">
                        <label className="min-w-0 flex-1">
                          <span className="mb-1 block font-semibold text-amber-900">
                            WhatsApp{formData.reserva_destinatario_manual === "clinica" ? ` ${indice + 1}` : ""}
                          </span>
                          <input
                            type="tel"
                            inputMode="tel"
                            value={telefone}
                            onChange={(event) => atualizarWhatsappDestinatarioEdicao(indice, event.target.value)}
                            placeholder="(85) 99999-9999"
                            className="w-full rounded-md border border-amber-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-200"
                          />
                        </label>
                        {formData.reserva_destinatario_manual === "clinica" && whatsappsDestinatarioEdicao.length > 1 ? (
                          <button
                            type="button"
                            onClick={() => removerWhatsappClinicaEdicao(indice)}
                            className="rounded-md border border-red-200 p-2 text-red-600 transition hover:bg-red-50"
                            aria-label={`Remover WhatsApp ${indice + 1}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        ) : null}
                      </div>
                    ))}
                  </div>

                  {formData.reserva_destinatario_manual === "clinica" && whatsappsDestinatarioEdicao.length < 10 ? (
                    <button
                      type="button"
                      onClick={adicionarWhatsappClinicaEdicao}
                      className="mt-2 inline-flex items-center gap-1 font-semibold text-amber-800 hover:text-amber-950"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Adicionar outro número
                    </button>
                  ) : null}

                  <div className="mt-3 flex flex-wrap justify-end gap-2">
                    <button
                      type="button"
                      onClick={cancelarEdicaoWhatsappDestinatario}
                      disabled={salvandoWhatsappDestinatario}
                      className="rounded-md border border-gray-300 bg-white px-3 py-1.5 font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={() => void salvarWhatsappDestinatario()}
                      disabled={salvandoWhatsappDestinatario}
                      className="rounded-md bg-amber-700 px-3 py-1.5 font-semibold text-white hover:bg-amber-800 disabled:opacity-50"
                    >
                      {salvandoWhatsappDestinatario ? "Salvando..." : "Salvar contato"}
                    </button>
                  </div>
                </div>
              ) : null}

              <div className="mt-2">
                A alteração fica salva no cadastro. Se houver mais de um WhatsApp, você escolherá o número antes de abrir a conversa. O envio continua manual enquanto a Meta analisa a empresa.
              </div>
            </div>

          </div>
        </div>
      )}
    </>
  );
}
