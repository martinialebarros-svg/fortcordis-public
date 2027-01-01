"use client";

// Tela que substitui a janela de novo agendamento depois de salvar: mensagem
// para a clínica ou o tutor, escolha do modelo e do WhatsApp, copiar, abrir
// e enviar. Antes ficava dentro de NovoAgendamentoModal.tsx; o texto do bloco é o mesmo.

import type { Dispatch, MutableRefObject, SetStateAction } from "react";
import { Check, Copy, Loader2, MessageCircle, Send, X } from "lucide-react";
import { formatarWhatsAppVisual } from "@/lib/clinica-whatsapp";
import {
  AGENDA_WHATSAPP_TEMPLATES,
  type AgendaWhatsAppTemplateKey,
} from "@/lib/agenda-whatsapp-templates";
import type { MensagemAgendaPosCriacao } from "./tipos";

type TelaMensagemAgendaCriadaProps = {
  mensagemAgendaCriada: MensagemAgendaPosCriacao;
  setMensagemAgendaCriada: Dispatch<SetStateAction<MensagemAgendaPosCriacao | null>>;
  whatsappMensagemSelecionado: string;
  setWhatsappMensagemSelecionado: Dispatch<SetStateAction<string>>;
  envioAutomaticoStatus: "idle" | "sending" | "sent";
  setEnvioAutomaticoStatus: Dispatch<SetStateAction<"idle" | "sending" | "sent">>;
  envioAutomaticoIdempotencyRef: MutableRefObject<string>;
  feedbackMensagemAgenda: string;
  setFeedbackMensagemAgenda: Dispatch<SetStateAction<string>>;
  modeloAgendaSelecionado: AgendaWhatsAppTemplateKey;
  setModeloAgendaSelecionado: Dispatch<SetStateAction<AgendaWhatsAppTemplateKey>>;
  mensagemAgendaServicoInvalido: boolean;
  obterMensagemAgendaAtual: () => string;
  copiarMensagemAgenda: () => Promise<void>;
  enviarModeloAgendaPeloFortCordis: () => Promise<void>;
  abrirWhatsAppMensagemAgenda: () => void;
  isEditando: boolean;
  onClose: () => void;
};

export default function TelaMensagemAgendaCriada({
  mensagemAgendaCriada,
  setMensagemAgendaCriada,
  whatsappMensagemSelecionado,
  setWhatsappMensagemSelecionado,
  envioAutomaticoStatus,
  setEnvioAutomaticoStatus,
  envioAutomaticoIdempotencyRef,
  feedbackMensagemAgenda,
  setFeedbackMensagemAgenda,
  modeloAgendaSelecionado,
  setModeloAgendaSelecionado,
  mensagemAgendaServicoInvalido,
  obterMensagemAgendaAtual,
  copiarMensagemAgenda,
  enviarModeloAgendaPeloFortCordis,
  abrirWhatsAppMensagemAgenda,
  isEditando,
  onClose,
}: TelaMensagemAgendaCriadaProps) {
  const possuiTelefone = Boolean(whatsappMensagemSelecionado);
  const ehReserva = mensagemAgendaCriada.tipo === "reserva";
  const destinatarioLabel = mensagemAgendaCriada.destinatarioTipo === "clinica" ? "Clínica" : "Tutor";
  const mensagemAgendaAtual = obterMensagemAgendaAtual();
  const modelosAgendaDisponiveis: AgendaWhatsAppTemplateKey[] =
    mensagemAgendaCriada.modeloSugerido === "appointmentCancellation"
      ? ["appointmentCancellation"]
      : ["appointmentReminderService", "appointmentReminder", "appointmentChange", "appointmentMissingData"];

  return (
    <div className="fc-appointment-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="fc-mensagem-agenda-title"
      >
        <div className="flex items-center justify-between border-b border-emerald-100 bg-emerald-50 px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <Check className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <div className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                {ehReserva ? "Reserva criada" : "Agendamento criado"}
              </div>
              <h2 id="fc-mensagem-agenda-title" className="truncate text-xl font-bold text-gray-900">
                {ehReserva ? "Envie o prazo pelo WhatsApp" : "Avise que o horário foi agendado"}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={() => (isEditando ? setMensagemAgendaCriada(null) : onClose())}
            className="rounded-full p-2 text-gray-500 transition hover:bg-white hover:text-gray-700"
            aria-label="Fechar mensagem da agenda"
            title="Fechar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[75vh] space-y-4 overflow-y-auto p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2">
              <div className="text-xs font-medium uppercase tracking-wide text-gray-500">Destinatário</div>
              <div className="mt-1 text-sm font-semibold text-gray-900">
                {destinatarioLabel}: {mensagemAgendaCriada.destinatarioNome || "não identificado"}
              </div>
              {mensagemAgendaCriada.telefones.length > 1 ? (
                <div className="mt-2">
                  <label htmlFor="fc-whatsapp-destino" className="mb-1 block text-xs font-medium text-gray-600">
                    Escolha o WhatsApp
                  </label>
                  <select
                    id="fc-whatsapp-destino"
                    value={whatsappMensagemSelecionado}
                    onChange={(event) => {
                      setWhatsappMensagemSelecionado(event.target.value);
                      setEnvioAutomaticoStatus("idle");
                      envioAutomaticoIdempotencyRef.current = "";
                      setFeedbackMensagemAgenda("");
                    }}
                    className="w-full rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm text-gray-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                  >
                    {mensagemAgendaCriada.telefones.map((telefone, indice) => (
                      <option key={`${telefone}-${indice}`} value={telefone}>
                        WhatsApp {indice + 1} — {formatarWhatsAppVisual(telefone)}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="mt-0.5 text-xs text-gray-600">
                  {possuiTelefone ? formatarWhatsAppVisual(whatsappMensagemSelecionado) : "Sem WhatsApp cadastrado"}
                </div>
              )}
            </div>
            <div className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2">
              <div className="text-xs font-medium uppercase tracking-wide text-gray-500">
                {ehReserva ? "Prazo informado" : "Situação"}
              </div>
              <div className="mt-1 text-sm font-semibold text-gray-900">
                {ehReserva ? mensagemAgendaCriada.prazoLabel : "Horário agendado"}
              </div>
            </div>
          </div>

          <div>
            {!ehReserva ? (
              <div className="mb-4">
                <label htmlFor="fc-modelo-whatsapp-agenda" className="mb-1 block text-sm font-medium text-gray-700">
                  Modelo de mensagem
                </label>
                <select
                  id="fc-modelo-whatsapp-agenda"
                  value={modeloAgendaSelecionado}
                  onChange={(event) => {
                    setModeloAgendaSelecionado(event.target.value as AgendaWhatsAppTemplateKey);
                    setEnvioAutomaticoStatus("idle");
                    envioAutomaticoIdempotencyRef.current = "";
                    setFeedbackMensagemAgenda("");
                  }}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                >
                  {modelosAgendaDisponiveis.map((templateKey) => (
                    <option key={templateKey} value={templateKey}>
                      {AGENDA_WHATSAPP_TEMPLATES[templateKey].label}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
            <label htmlFor="fc-mensagem-agenda" className="mb-1 block text-sm font-medium text-gray-700">
              Mensagem pronta
            </label>
            <textarea
              id="fc-mensagem-agenda"
              readOnly
              rows={12}
              value={mensagemAgendaAtual}
              onFocus={(event) => event.currentTarget.select()}
              className="w-full resize-none rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm leading-6 text-gray-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
            />
            {mensagemAgendaServicoInvalido ? (
              <div role="alert" className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                Confira o serviço salvo no agendamento antes de preparar o lembrete com serviço. O nome deve ter até 300 caracteres.
              </div>
            ) : null}
          </div>

          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            {ehReserva ? "A reserva já foi salva." : "O agendamento já foi salvo."} Enviar pelo FortCordis usa o
            modelo aprovado; Abrir WhatsApp e Copiar mensagem continuam disponíveis como alternativa manual.
          </div>

          {isEditando ? (
            <div className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-900">
              Esta mensagem foi gerada com os dados atuais do formulário. Se você alterou paciente, tutor ou
              outro campo, clique em <strong>Salvar Alterações</strong> depois de voltar para confirmar.
            </div>
          ) : null}

          {!possuiTelefone ? (
            <div className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-800">
              O WhatsApp será aberto sem destinatário. Escolha o contato correto antes de enviar.
            </div>
          ) : null}

          {feedbackMensagemAgenda ? (
            <div aria-live="polite" className="text-sm font-medium text-gray-700">
              {feedbackMensagemAgenda}
            </div>
          ) : null}
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-gray-200 bg-gray-50 px-5 py-4 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={() => (isEditando ? setMensagemAgendaCriada(null) : onClose())}
            className="fc-appointment-button-secondary"
          >
            {isEditando ? "Voltar ao formulário" : "Concluir"}
          </button>
          <button
            type="button"
            onClick={() => void copiarMensagemAgenda()}
            disabled={mensagemAgendaServicoInvalido}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-emerald-600 bg-white px-4 py-2 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Copy className="h-4 w-4" />
            Copiar mensagem
          </button>
          <button
            type="button"
            onClick={() => void enviarModeloAgendaPeloFortCordis()}
            disabled={mensagemAgendaServicoInvalido || !possuiTelefone || !mensagemAgendaCriada.agendamentoId || envioAutomaticoStatus !== "idle"}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {envioAutomaticoStatus === "sending" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : envioAutomaticoStatus === "sent" ? (
              <Check className="h-4 w-4" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            {envioAutomaticoStatus === "sending"
              ? "Enviando..."
              : envioAutomaticoStatus === "sent"
                ? "Enviado pelo FortCordis"
                : "Enviar pelo FortCordis"}
          </button>
          <button
            type="button"
            onClick={abrirWhatsAppMensagemAgenda}
            disabled={mensagemAgendaServicoInvalido}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <MessageCircle className="h-4 w-4" />
            {possuiTelefone ? "Abrir WhatsApp" : "Abrir e escolher contato"}
          </button>
        </div>
      </div>
    </div>
  );
}
