"use client";

// Confirmações que a janela de novo agendamento pede antes de salvar: revisar
// uma reserva expirada, agendar com a agenda fechada e abrir exceção de
// conflito de deslocamento. Antes ficavam dentro de NovoAgendamentoModal.tsx;
// o texto de cada função é o mesmo.

import type { useFortinho } from "@/components/fortinho/FortinhoProvider";
import type { ConflitoDeslocamentoDetail, ReservaExpiradaDetail } from "./tipos";
import { extrairMensagemErro } from "./utilitarios";

export function useConfirmacoesAgendamento(
  fortinho: ReturnType<typeof useFortinho>,
  isAdmin: boolean,
) {
  const confirmarRevisaoReservaExpirada = async (
    detail: ReservaExpiradaDetail
  ): Promise<boolean> => {
    const reativandoMesmaReserva =
      detail.codigo === "CONFIRMACAO_REATIVACAO_RESERVA_EXPIRADA";
    const reserva = detail.reservas_expiradas?.[0];
    const contexto = reserva
      ? [
          `Clínica: ${reserva.clinica || "Pendente"}`,
          `Tutor: ${reserva.tutor || "Pendente"}`,
          `Pet: ${reserva.paciente || "Pendente"}`,
        ].join("\n")
      : "";

    return fortinho.confirm({
      title: reativandoMesmaReserva
        ? "Confirmação recebida após o prazo"
        : "ATENÇÃO: este horário teve uma reserva expirada",
      message:
        `${extrairMensagemErro(
          detail,
          "Este horário já teve uma reserva que expirou."
        )}` +
        `${contexto ? `\n\n${contexto}` : ""}` +
        (reativandoMesmaReserva
          ? "\n\nConfirme somente se este mesmo cliente respondeu depois do vencimento. O sistema verificará novamente se o horário continua livre antes de agendar."
          : "\n\nAntes de agendar outra pessoa, volte às mensagens do WhatsApp e confira se a clínica enviou os dados após o prazo. Só continue se não houver resposta."),
      mood: "alert",
      gesture: "open-arms",
      confirmLabel: reativandoMesmaReserva
        ? "Cliente confirmou; verificar e agendar"
        : "Revisei as mensagens e quero agendar",
      cancelLabel: reativandoMesmaReserva ? "Cancelar" : "Voltar e verificar WhatsApp",
    });
  };

  const confirmarAgendamentoAgendaFechadaAdmin = async (motivo: string): Promise<boolean> =>
    fortinho.confirm({
      title: "Agenda fechada",
      message:
        `${motivo}\n\nEste agendamento ficará fora do horário de funcionamento. ` +
        "A confirmação não altera a configuração da agenda e ficará registrada na auditoria. Deseja continuar?",
      mood: "alert",
      gesture: "open-arms",
      confirmLabel: "Confirmar agendamento",
      cancelLabel: "Voltar",
    });

  const confirmarExcecaoConflitoAdmin = async (conflito: ConflitoDeslocamentoDetail): Promise<boolean> => {
    if (!isAdmin) return false;

    const mensagemConflito = extrairMensagemErro(
      conflito,
      "Conflito operacional de deslocamento detectado para este horario."
    );
    return fortinho.confirm({
      title: "Conflito operacional",
      message:
        `${mensagemConflito}\n\nComo admin, deseja conceder excecao para concluir o agendamento neste horario?`,
      mood: "alert",
      gesture: "open-arms",
      confirmLabel: "Conceder excecao",
      cancelLabel: "Cancelar",
    });
  };

  return {
    confirmarRevisaoReservaExpirada,
    confirmarAgendamentoAgendaFechadaAdmin,
    confirmarExcecaoConflitoAdmin,
  };
}
