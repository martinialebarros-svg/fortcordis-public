"use client";

// Mensagem da agenda depois de salvar o agendamento ou a reserva: modelo
// escolhido, texto, copiar, abrir no WhatsApp e enviar pelo FortCordis.
// Antes ficava dentro de NovoAgendamentoModal.tsx; o texto de cada parte é o mesmo.

import { useRef, useState } from "react";
import api from "@/lib/axios";
import { montarLinkWhatsAppReserva } from "@/lib/agenda-reserva-manual";
import {
  isValidAgendaWhatsAppServiceName,
  renderAgendaWhatsAppTemplate,
  type AgendaWhatsAppTemplateKey,
} from "@/lib/agenda-whatsapp-templates";
import type { MensagemAgendaPosCriacao } from "./tipos";
import { extrairMensagemErro, salvarUltimoWhatsappSelecionado } from "./utilitarios";

export function useMensagemAgendaCriada() {
  const [mensagemAgendaCriada, setMensagemAgendaCriada] = useState<MensagemAgendaPosCriacao | null>(null);
  const [feedbackMensagemAgenda, setFeedbackMensagemAgenda] = useState("");
  const [whatsappMensagemSelecionado, setWhatsappMensagemSelecionado] = useState("");
  const [envioAutomaticoStatus, setEnvioAutomaticoStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [modeloAgendaSelecionado, setModeloAgendaSelecionado] = useState<AgendaWhatsAppTemplateKey>("reservation");
  const envioAutomaticoIdempotencyRef = useRef("");

  const mensagemAgendaServicoInvalido = modeloAgendaSelecionado === "appointmentReminderService" &&
    !isValidAgendaWhatsAppServiceName(mensagemAgendaCriada?.servicoNome);

  const obterMensagemAgendaAtual = (): string => {
    if (!mensagemAgendaCriada || mensagemAgendaServicoInvalido) return "";
    const pacienteNomeOuPlaceholder = mensagemAgendaCriada.pacienteNome
      || (modeloAgendaSelecionado === "reservation" || modeloAgendaSelecionado === "appointmentMissingData"
        ? "seu pet"
        : "");
    const parameters = [
      mensagemAgendaCriada.destinatarioNome,
      pacienteNomeOuPlaceholder,
      mensagemAgendaCriada.dataLabel,
      mensagemAgendaCriada.horaLabel,
    ];
    if (modeloAgendaSelecionado === "reservation") {
      parameters.push(mensagemAgendaCriada.prazoLabel || "");
    } else if (modeloAgendaSelecionado === "appointmentReminderService") {
      parameters.push(mensagemAgendaCriada.servicoNome);
    }
    return renderAgendaWhatsAppTemplate(modeloAgendaSelecionado, parameters);
  };

  const abrirWhatsAppMensagemAgenda = () => {
    if (!mensagemAgendaCriada || mensagemAgendaServicoInvalido) return;
    const url = montarLinkWhatsAppReserva(whatsappMensagemSelecionado, obterMensagemAgendaAtual());
    window.open(url, "_blank", "noopener,noreferrer");
    salvarUltimoWhatsappSelecionado(
      mensagemAgendaCriada.destinatarioTipo,
      mensagemAgendaCriada.destinatarioId,
      whatsappMensagemSelecionado,
    );
    setFeedbackMensagemAgenda(
      whatsappMensagemSelecionado
        ? "WhatsApp aberto com o destinatario e a mensagem preenchidos. Revise e envie manualmente."
        : "WhatsApp aberto sem destinatario fixo. Selecione o contato, revise e envie manualmente."
    );
  };

  const copiarMensagemAgenda = async () => {
    if (!mensagemAgendaCriada || mensagemAgendaServicoInvalido) return;
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard indisponivel");
      }
      await navigator.clipboard.writeText(obterMensagemAgendaAtual());
      salvarUltimoWhatsappSelecionado(
        mensagemAgendaCriada.destinatarioTipo,
        mensagemAgendaCriada.destinatarioId,
        whatsappMensagemSelecionado,
      );
      setFeedbackMensagemAgenda("Mensagem copiada.");
    } catch (_error) {
      setFeedbackMensagemAgenda("Nao foi possivel copiar automaticamente. Selecione o texto e copie manualmente.");
    }
  };

  const enviarModeloAgendaPeloFortCordis = async () => {
    if (
      !mensagemAgendaCriada?.agendamentoId ||
      mensagemAgendaServicoInvalido ||
      !whatsappMensagemSelecionado ||
      envioAutomaticoStatus === "sending" ||
      envioAutomaticoStatus === "sent"
    ) {
      return;
    }

    if (!envioAutomaticoIdempotencyRef.current) {
      envioAutomaticoIdempotencyRef.current = typeof globalThis.crypto?.randomUUID === "function"
        ? globalThis.crypto.randomUUID()
        : `agenda-${modeloAgendaSelecionado}-${mensagemAgendaCriada.agendamentoId}-${Date.now()}`;
    }

    setEnvioAutomaticoStatus("sending");
    setFeedbackMensagemAgenda("Enviando o modelo aprovado pela Meta...");
    try {
      const endpoint = modeloAgendaSelecionado === "reservation"
        ? `/agenda/${mensagemAgendaCriada.agendamentoId}/whatsapp/reserva`
        : `/agenda/${mensagemAgendaCriada.agendamentoId}/whatsapp/modelo`;
      await api.post(endpoint, {
        destination: whatsappMensagemSelecionado,
        recipient_type: mensagemAgendaCriada.destinatarioTipo,
        idempotency_key: envioAutomaticoIdempotencyRef.current,
        ...(modeloAgendaSelecionado === "reservation"
          ? {}
          : { template_key: modeloAgendaSelecionado }),
      });
      salvarUltimoWhatsappSelecionado(
        mensagemAgendaCriada.destinatarioTipo,
        mensagemAgendaCriada.destinatarioId,
        whatsappMensagemSelecionado,
      );

      let avisoDadosPendentesEnviado = false;
      if (modeloAgendaSelecionado === "reservation") {
        try {
          await api.post(`/agenda/${mensagemAgendaCriada.agendamentoId}/whatsapp/modelo`, {
            destination: whatsappMensagemSelecionado,
            recipient_type: mensagemAgendaCriada.destinatarioTipo,
            idempotency_key: typeof globalThis.crypto?.randomUUID === "function"
              ? globalThis.crypto.randomUUID()
              : `agenda-appointmentMissingData-${mensagemAgendaCriada.agendamentoId}-${Date.now()}`,
            template_key: "appointmentMissingData",
          });
          avisoDadosPendentesEnviado = true;
        } catch {
          // A reserva em si ja foi enviada com sucesso; o aviso de dados
          // pendentes e um complemento, nao deve derrubar o feedback principal.
        }
      }

      setEnvioAutomaticoStatus("sent");
      setFeedbackMensagemAgenda(
        modeloAgendaSelecionado === "reservation"
          ? avisoDadosPendentesEnviado
            ? "Reserva enviada, junto com o aviso de dados pendentes do tutor/paciente. Os botões Confirmar e Solicitar alteração estão vinculados ao agendamento."
            : "Reserva enviada pelo FortCordis, mas não foi possível enviar o aviso de dados pendentes automaticamente. Os botões Confirmar e Solicitar alteração estão vinculados ao agendamento."
          : "Modelo enviado pelo FortCordis. As respostas chegarão à Caixa de Entrada do WhatsApp para acompanhamento da equipe."
      );
    } catch (error: any) {
      const detail = error?.response?.data?.detail ?? error?.message;
      setEnvioAutomaticoStatus("idle");
      setFeedbackMensagemAgenda(
        extrairMensagemErro(detail, "Nao foi possivel enviar automaticamente. Use Abrir WhatsApp como alternativa.")
      );
    }
  };

  return {
    mensagemAgendaCriada,
    setMensagemAgendaCriada,
    feedbackMensagemAgenda,
    setFeedbackMensagemAgenda,
    whatsappMensagemSelecionado,
    setWhatsappMensagemSelecionado,
    envioAutomaticoStatus,
    setEnvioAutomaticoStatus,
    modeloAgendaSelecionado,
    setModeloAgendaSelecionado,
    envioAutomaticoIdempotencyRef,
    mensagemAgendaServicoInvalido,
    obterMensagemAgendaAtual,
    abrirWhatsAppMensagemAgenda,
    copiarMensagemAgenda,
    enviarModeloAgendaPeloFortCordis,
  };
}
