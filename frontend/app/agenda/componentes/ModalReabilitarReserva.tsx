"use client";

// Janela que reabilita uma reserva expirada com um novo prazo.
// Antes ficava dentro de app/agenda/page.tsx; o texto do bloco e o mesmo.

import type { Dispatch, SetStateAction } from "react";
import { obterTituloAgendamentoPorOrigem } from "@/lib/agenda-shared-actions";
import { PRAZO_REABILITACAO_HORAS_MAX, PRAZO_REABILITACAO_HORAS_MIN, calcularPrazoReabilitacao, normalizarPrazoReabilitacaoHoras } from "@/lib/agenda-reabilitar-reserva";
import { RefreshCw, TimerReset } from "lucide-react";
import type { Agendamento } from "../tipos";

export type ModalReabilitarReservaProps = {
  modalReabilitarReserva: Agendamento | null;
  prazoReabilitacaoHoras: string;
  reabilitandoReservaId: number | null;
  formatarDataHoraAgendamento: (ag: Agendamento) => string;
  setPrazoReabilitacaoHoras: Dispatch<SetStateAction<string>>;
  setModalReabilitarReserva: Dispatch<SetStateAction<Agendamento | null>>;
  confirmarReabilitacaoReserva: () => Promise<void>;
};

export default function ModalReabilitarReserva({
  modalReabilitarReserva,
  prazoReabilitacaoHoras,
  reabilitandoReservaId,
  formatarDataHoraAgendamento,
  setPrazoReabilitacaoHoras,
  setModalReabilitarReserva,
  confirmarReabilitacaoReserva,
}: ModalReabilitarReservaProps) {
  return (
    <>
      {modalReabilitarReserva && (() => {
        const horasInformadas = normalizarPrazoReabilitacaoHoras(prazoReabilitacaoHoras);
        const previsao =
          horasInformadas === null
            ? null
            : calcularPrazoReabilitacao(horasInformadas, modalReabilitarReserva.inicio);
        const salvando = reabilitandoReservaId === modalReabilitarReserva.id;

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
            <div className="mx-4 w-full max-w-md rounded-lg bg-white p-6">
              <h3 className="text-lg font-bold text-gray-900">Reabilitar reserva</h3>
              <p className="mt-1 text-sm text-gray-600">
                A reserva de{" "}
                <span className="font-semibold">
                  {obterTituloAgendamentoPorOrigem(
                    modalReabilitarReserva.origem_atendimento,
                    modalReabilitarReserva.clinica
                  )}
                </span>{" "}
                em {formatarDataHoraAgendamento(modalReabilitarReserva)} volta a segurar o
                horário por mais um período, até a clínica enviar os dados do paciente.
              </p>

              <div className="mt-4">
                <label
                  htmlFor="reabilitar-reserva-horas"
                  className="mb-1 block text-xs font-semibold uppercase tracking-wide text-amber-800"
                >
                  Novo prazo para confirmação
                </label>
                <div className="flex max-w-xs overflow-hidden rounded-lg border border-amber-300 bg-white focus-within:border-amber-500 focus-within:ring-2 focus-within:ring-amber-200">
                  <input
                    id="reabilitar-reserva-horas"
                    type="number"
                    min={PRAZO_REABILITACAO_HORAS_MIN}
                    max={PRAZO_REABILITACAO_HORAS_MAX}
                    step="0.5"
                    inputMode="decimal"
                    value={prazoReabilitacaoHoras}
                    onChange={(event) => setPrazoReabilitacaoHoras(event.target.value)}
                    className="min-w-0 flex-1 border-0 px-3 py-2 text-gray-900 outline-none"
                  />
                  <span className="flex items-center border-l border-amber-200 bg-amber-50 px-3 font-medium text-amber-800">
                    horas
                  </span>
                </div>
                <div className="mt-2 text-sm">
                  {horasInformadas === null ? (
                    <span className="text-red-600">
                      Informe um prazo entre {PRAZO_REABILITACAO_HORAS_MIN} e{" "}
                      {PRAZO_REABILITACAO_HORAS_MAX} horas.
                    </span>
                  ) : previsao?.indisponivel ? (
                    <span className="text-red-600">
                      Este horário está próximo demais (ou já passou) para uma nova reserva.
                      Agende direto com os dados do paciente ou escolha outro horário.
                    </span>
                  ) : (
                    <span className="text-gray-700">
                      Confirmar até <span className="font-semibold">{previsao?.prazoLegivel}</span>
                      {previsao?.encurtado
                        ? " (encurtado para terminar antes do horário reservado)"
                        : ""}
                    </span>
                  )}
                </div>
              </div>

              <p className="mt-4 rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
                O sistema confere se o horário continua livre e sem conflito com outros
                agendamentos antes de reservar de novo. Avise a clínica do novo prazo pelo
                WhatsApp.
              </p>

              <div className="mt-6 flex justify-end gap-3">
                <button
                  onClick={() => setModalReabilitarReserva(null)}
                  disabled={salvando}
                  className="rounded-lg border border-gray-300 px-4 py-2 text-gray-600 hover:text-gray-900"
                >
                  Cancelar
                </button>
                <button
                  onClick={confirmarReabilitacaoReserva}
                  disabled={salvando || horasInformadas === null || Boolean(previsao?.indisponivel)}
                  className="flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2 text-white hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {salvando ? (
                    <RefreshCw className="h-4 w-4 animate-spin" />
                  ) : (
                    <TimerReset className="h-4 w-4" />
                  )}
                  Reabilitar reserva
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </>
  );
}
