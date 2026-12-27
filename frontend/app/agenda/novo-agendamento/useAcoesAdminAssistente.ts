"use client";

// Ações administrativas do assistente da janela de novo agendamento:
// registrar a recusa das ofertas, liberar o horário retroativo, registrar o
// desfecho sem agendamento e conceder ou revogar a exceção do administrador.
// Antes ficavam dentro de NovoAgendamentoModal.tsx; o texto de cada função é
// o mesmo.

import type { Dispatch, SetStateAction } from "react";
import api from "@/lib/axios";
import type { useFortinho } from "@/components/fortinho/FortinhoProvider";
import type { AssistenteDecisao, FormDataAgenda } from "./tipos";
import { extrairMensagemErro, isDataPassada } from "./utilitarios";

interface EntradaAcoesAdminAssistente {
  onClose: () => void;
  isAdmin: boolean;
  fortinho: ReturnType<typeof useFortinho>;
  ofertasPanoramicasConsultadas: boolean;
  setErroSugestoes: Dispatch<SetStateAction<string>>;
  setMensagemSugestoes: Dispatch<SetStateAction<string>>;
  indiceSugestaoAtual: number;
  decisaoAssistente: AssistenteDecisao;
  setDecisaoAssistente: Dispatch<SetStateAction<AssistenteDecisao>>;
  motivoSemOpcao: string;
  setMotivoSemOpcao: Dispatch<SetStateAction<string>>;
  setExcecaoConcedida: Dispatch<SetStateAction<boolean>>;
  setRegistrandoEncerramento: Dispatch<SetStateAction<boolean>>;
  dataContatoAssistente: string;
  formData: FormDataAgenda;
  isEditando: boolean;
  atendimentoDomiciliar: boolean;
  resetFluxoAssistente: (preservarMensagemProximidade?: boolean) => void;
  destinoOperacionalAtualLabel: string;
  totalSugestoes: number;
}

export function useAcoesAdminAssistente({
  onClose,
  isAdmin,
  fortinho,
  ofertasPanoramicasConsultadas,
  setErroSugestoes,
  setMensagemSugestoes,
  indiceSugestaoAtual,
  decisaoAssistente,
  setDecisaoAssistente,
  motivoSemOpcao,
  setMotivoSemOpcao,
  setExcecaoConcedida,
  setRegistrandoEncerramento,
  dataContatoAssistente,
  formData,
  isEditando,
  atendimentoDomiciliar,
  resetFluxoAssistente,
  destinoOperacionalAtualLabel,
  totalSugestoes,
}: EntradaAcoesAdminAssistente) {
  const liberarFluxoManual = () => {
    if (!ofertasPanoramicasConsultadas) {
      setErroSugestoes("Gere e visualize as ofertas do assistente antes de registrar recusa.");
      return;
    }
    if (totalSugestoes < 1) {
      setErroSugestoes("Nao e possivel registrar recusa sem ao menos 1 oferta exibida no panorama.");
      return;
    }
    setDecisaoAssistente("sem_opcao");
    setExcecaoConcedida(false);
    setErroSugestoes("");
    setMensagemSugestoes(
      isAdmin
        ? "Nenhuma oferta panoramica atendeu. Registre o motivo e conceda excecao para liberar data/hora manual."
        : "Nenhuma oferta panoramica atendeu. Registre o motivo e solicite excecao ao administrador."
    );
  };

  const liberarFluxoRetroativoAdmin = () => {
    if (!isAdmin) {
      setErroSugestoes("Apenas administradores podem registrar agendamento retroativo.");
      return;
    }
    if (!ofertasPanoramicasConsultadas) {
      setErroSugestoes("Gere as ofertas primeiro para registrar a tentativa do assistente.");
      return;
    }
    if (!isDataPassada(formData.data)) {
      setErroSugestoes("Fluxo retroativo disponivel apenas para datas passadas.");
      return;
    }
    setDecisaoAssistente("sem_opcao");
    setExcecaoConcedida(true);
    if (!(motivoSemOpcao || "").trim()) {
      setMotivoSemOpcao("Registro retroativo: atendimento realizado e lancado apos a data original.");
    }
    setErroSugestoes("");
    setMensagemSugestoes(
      "Modo retroativo liberado por admin. Revise data/hora, confirme o motivo e salve o agendamento."
    );
  };

  const registrarDesfechoSemAgendamento = async (
    tipo: "solicitacao_excecao" | "encerramento_sem_agendamento"
  ) => {
    const motivo = String(motivoSemOpcao || "").trim();
    if (!motivo) {
      setErroSugestoes("Registre o motivo antes de concluir sem agendamento.");
      return;
    }

    try {
      setRegistrandoEncerramento(true);
      const clinicaId = Number.parseInt(formData.clinica_id || "", 10);
      const tutorId = Number.parseInt(formData.tutor_id || "", 10);
      const servicoId = Number.parseInt(formData.servico_id || "", 10);
      await api.post("/agenda/assistente/encerramento", {
        tipo,
        motivo,
        origem_atendimento: formData.origem_atendimento,
        clinica_id: atendimentoDomiciliar ? null : (Number.isFinite(clinicaId) ? clinicaId : null),
        tutor_id: atendimentoDomiciliar && Number.isFinite(tutorId) ? tutorId : null,
        servico_id: Number.isFinite(servicoId) ? servicoId : null,
        data_referencia: String(formData.data || "").trim() || null,
        data_contato: String(dataContatoAssistente || "").trim() || null,
        contexto: {
          total_sugestoes: totalSugestoes,
          indice_sugestao_atual: indiceSugestaoAtual + 1,
          decisao_assistente: decisaoAssistente,
          destino_operacional: destinoOperacionalAtualLabel,
          perfil: isAdmin ? "admin" : "nao_admin",
        },
      });

      fortinho.notify({
        title: tipo === "solicitacao_excecao" ? "Solicitacao registrada" : "Encerramento registrado",
        message:
          tipo === "solicitacao_excecao"
            ? "Solicitacao de excecao enviada para administracao. Atendimento encerrado sem agendamento."
            : "Atendimento encerrado sem agendamento com motivo registrado.",
        mood: "happy",
        gesture: "wave",
      });
      onClose();
    } catch (error: any) {
      const detail = error?.response?.data?.detail ?? error?.message;
      setErroSugestoes(extrairMensagemErro(detail, "Nao foi possivel registrar este desfecho agora."));
    } finally {
      setRegistrandoEncerramento(false);
    }
  };

  const abrirExcecaoAdmin = () => {
    if (!isAdmin || isEditando) return;
    resetFluxoAssistente(false);
    setDecisaoAssistente("sem_opcao");
  };

  const concederExcecaoAdmin = () => {
    if (!isAdmin) {
      setErroSugestoes("Apenas administradores podem conceder excecao de horario.");
      return;
    }
    if (!(motivoSemOpcao || "").trim()) {
      setErroSugestoes("Registre o motivo antes de conceder excecao.");
      return;
    }
    setExcecaoConcedida(true);
    setMensagemSugestoes(
      "Excecao concedida por admin. Ajuste data/hora manualmente e conclua o agendamento."
    );
    setErroSugestoes("");
  };

  const revogarExcecaoAdmin = () => {
    setExcecaoConcedida(false);
    setMensagemSugestoes(
      "Excecao revogada. O fluxo voltou para bloqueio de data/hora manual."
    );
  };

  return {
    liberarFluxoManual,
    liberarFluxoRetroativoAdmin,
    registrarDesfechoSemAgendamento,
    abrirExcecaoAdmin,
    concederExcecaoAdmin,
    revogarExcecaoAdmin,
  };
}
