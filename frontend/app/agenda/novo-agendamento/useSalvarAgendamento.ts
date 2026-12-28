"use client";

// Salvamento do agendamento da janela de novo agendamento: valida o
// formulário, monta o pedido, envia à API (com as confirmações de agenda
// fechada, conflito de deslocamento e reserva expirada) e limpa a janela.
// Antes ficava dentro de NovoAgendamentoModal.tsx; o texto da função é o mesmo.

import type { Dispatch, MutableRefObject, SetStateAction } from "react";
import api from "@/lib/axios";
import type { useFortinho } from "@/components/fortinho/FortinhoProvider";
import { validarHorarioAgendamento } from "@/lib/agenda-config";
import { normalizeAgendaWhatsAppServiceName } from "@/lib/agenda-whatsapp-templates";
import type {
  AgendaExcecaoConfig,
  AgendaFeriadoConfig,
  AgendaSemanalConfig,
} from "@/lib/agenda-config";
import type {
  AgendaWhatsAppTemplateKey,
} from "@/lib/agenda-whatsapp-templates";
import type {
  PedidoAgenda,
} from "@/lib/whatsapp-pedido-agenda";
import type {
  AssistenteDecisao,
  ConflitoDeslocamentoDetail,
  FormDataAgenda,
  MensagemAgendaPosCriacao,
  ReservaExpiradaDetail,
  SugestaoHorarioItem,
  SugestaoProximidadeResponse,
} from "./tipos";
import {
  agoraFortalezaIso,
  buildInitialFormData,
  extrairConflitoDeslocamento,
  extrairMensagemErro,
  extrairReservaExpirada,
  motivoAgendaFechadaConfirmavel,
  toApiDateTime,
} from "./utilitarios";

interface EntradaSalvarAgendamento {
  setErroSalvamento: Dispatch<SetStateAction<string>>;
  isEditando: boolean;
  divergenciasWhatsApp: string[];
  divergenciaAceita: string;
  chaveDivergencia: string;
  fortinho: ReturnType<typeof useFortinho>;
  setLoading: Dispatch<SetStateAction<boolean>>;
  editandoWhatsappDestinatario: boolean;
  formData: FormDataAgenda;
  atendimentoDomiciliar: boolean;
  tutorSelecionadoGeorreferenciado: boolean;
  clinicaSelecionadaGeorreferenciada: boolean;
  decisaoAssistente: AssistenteDecisao;
  motivoSemOpcao: string;
  isAdmin: boolean;
  excecaoConcedida: boolean;
  obterDuracaoServicoSelecionado: () => number;
  agendaSemanal: AgendaSemanalConfig;
  agendaFeriados: AgendaFeriadoConfig[];
  agendaExcecoes: AgendaExcecaoConfig[];
  parseAgendamentoInicio: (ag: any) => Date | null;
  agendamento: any;
  confirmarAgendamentoAgendaFechadaAdmin: (motivo: string) => Promise<boolean>;
  permiteSemPacienteTutor: boolean;
  construirMensagemAgendaPosCriacao: () => MensagemAgendaPosCriacao;
  sugestoesHorario: SugestaoHorarioItem[];
  indiceSugestaoAtual: number;
  statusFormulario: any;
  pedidoWhatsApp: PedidoAgenda | null | undefined;
  excecaoManualAtiva: boolean;
  confirmarRevisaoReservaExpirada: (detail: ReservaExpiradaDetail) => Promise<boolean>;
  confirmarExcecaoConflitoAdmin: (conflito: ConflitoDeslocamentoDetail) => Promise<boolean>;
  editandoReservaExpirada: boolean;
  setMensagemAgendaCriada: Dispatch<SetStateAction<MensagemAgendaPosCriacao | null>>;
  setWhatsappMensagemSelecionado: Dispatch<SetStateAction<string>>;
  setModeloAgendaSelecionado: Dispatch<SetStateAction<AgendaWhatsAppTemplateKey>>;
  setFeedbackMensagemAgenda: Dispatch<SetStateAction<string>>;
  setEnvioAutomaticoStatus: Dispatch<SetStateAction<"idle" | "sending" | "sent">>;
  envioAutomaticoIdempotencyRef: MutableRefObject<string>;
  onSuccess: (agendamentoCriado?: { data?: string | null | undefined; } | undefined, opcoes?: { manterModalAberto?: boolean | undefined; } | undefined) => void | Promise<void>;
  onClose: () => void;
  setFormData: Dispatch<SetStateAction<FormDataAgenda>>;
  defaultDate: string | undefined;
  defaultTime: string | undefined;
  setTutorSelecionado: Dispatch<SetStateAction<string>>;
  setSugestoesHorario: Dispatch<SetStateAction<SugestaoHorarioItem[]>>;
  setOfertasPanoramicasConsultadas: Dispatch<SetStateAction<boolean>>;
  setIndiceSugestaoAtual: Dispatch<SetStateAction<number>>;
  setDecisaoAssistente: Dispatch<SetStateAction<AssistenteDecisao>>;
  setMotivoSemOpcao: Dispatch<SetStateAction<string>>;
  setExcecaoConcedida: Dispatch<SetStateAction<boolean>>;
  setRegistrandoEncerramento: Dispatch<SetStateAction<boolean>>;
  setItensIgnoradosJanela: Dispatch<SetStateAction<number>>;
  setErroSugestoes: Dispatch<SetStateAction<string>>;
  setMensagemSugestoes: Dispatch<SetStateAction<string>>;
  setMensagemProximidade: Dispatch<SetStateAction<string>>;
  setSugestaoProximidade: Dispatch<SetStateAction<SugestaoProximidadeResponse | null>>;
  resetFluxoAssistente: (preservarMensagemProximidade?: boolean) => void;
}

export function useSalvarAgendamento({
  setErroSalvamento,
  isEditando,
  divergenciasWhatsApp,
  divergenciaAceita,
  chaveDivergencia,
  fortinho,
  setLoading,
  editandoWhatsappDestinatario,
  formData,
  atendimentoDomiciliar,
  tutorSelecionadoGeorreferenciado,
  clinicaSelecionadaGeorreferenciada,
  decisaoAssistente,
  motivoSemOpcao,
  isAdmin,
  excecaoConcedida,
  obterDuracaoServicoSelecionado,
  agendaSemanal,
  agendaFeriados,
  agendaExcecoes,
  parseAgendamentoInicio,
  agendamento,
  confirmarAgendamentoAgendaFechadaAdmin,
  permiteSemPacienteTutor,
  construirMensagemAgendaPosCriacao,
  sugestoesHorario,
  indiceSugestaoAtual,
  statusFormulario,
  pedidoWhatsApp,
  excecaoManualAtiva,
  confirmarRevisaoReservaExpirada,
  confirmarExcecaoConflitoAdmin,
  editandoReservaExpirada,
  setMensagemAgendaCriada,
  setWhatsappMensagemSelecionado,
  setModeloAgendaSelecionado,
  setFeedbackMensagemAgenda,
  setEnvioAutomaticoStatus,
  envioAutomaticoIdempotencyRef,
  onSuccess,
  onClose,
  setFormData,
  defaultDate,
  defaultTime,
  setTutorSelecionado,
  setSugestoesHorario,
  setOfertasPanoramicasConsultadas,
  setIndiceSugestaoAtual,
  setDecisaoAssistente,
  setMotivoSemOpcao,
  setExcecaoConcedida,
  setRegistrandoEncerramento,
  setItensIgnoradosJanela,
  setErroSugestoes,
  setMensagemSugestoes,
  setMensagemProximidade,
  setSugestaoProximidade,
  resetFluxoAssistente,
}: EntradaSalvarAgendamento) {
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErroSalvamento("");
    if (!isEditando && divergenciasWhatsApp.length && divergenciaAceita !== chaveDivergencia) {
      fortinho.notify({ title: "Confira o pedido do WhatsApp", message: "Confirme a divergência de pet/tutor antes de salvar.", mood: "alert", gesture: "idle", sticky: true });
      return;
    }
    setLoading(true);

    try {
      if (!isEditando) {
        if (editandoWhatsappDestinatario) {
          throw new Error("Salve ou cancele a edição do WhatsApp antes de criar o agendamento.");
        }
        if (!formData.servico_id) {
          throw new Error(
            atendimentoDomiciliar
              ? "Selecione o servico antes de concluir o agendamento domiciliar."
              : "Selecione o servico antes de concluir o agendamento guiado."
          );
        }
        if (atendimentoDomiciliar) {
          if (!formData.tutor_id) {
            throw new Error("Selecione um tutor com endereco georreferenciado para o atendimento domiciliar.");
          }
          if (!tutorSelecionadoGeorreferenciado) {
            throw new Error("Georreferencie o endereco do tutor antes de salvar o atendimento domiciliar.");
          }
        } else {
          if (!formData.clinica_id) {
            throw new Error("Selecione uma clinica ja cadastrada para iniciar o assistente de agendamento.");
          }
          if (!clinicaSelecionadaGeorreferenciada) {
            throw new Error("Georreferencie a clinica selecionada na tela de Clinicas antes de continuar.");
          }
        }
        if (decisaoAssistente === "pendente") {
          throw new Error(
            "Conclua o assistente guiado: confirme aceite do cliente ou marque que nenhuma opcao atendeu."
          );
        }
        if (decisaoAssistente === "sem_opcao" && !(motivoSemOpcao || "").trim()) {
          throw new Error("Descreva o motivo da excecao para seguir com horario manual.");
        }
        if (decisaoAssistente === "sem_opcao" && (!isAdmin || !excecaoConcedida)) {
          if (isAdmin) {
            throw new Error("Conceda excecao de horario ou encerre sem agendamento antes de salvar.");
          }
          throw new Error(
            "Seu perfil nao pode liberar horario manual. Solicite excecao ao administrador ou encerre sem agendamento."
          );
        }
      }

      const inicio = new Date(`${formData.data}T${formData.hora}:00`);
      if (Number.isNaN(inicio.getTime())) {
        throw new Error("Data ou hora invalida.");
      }
      if (!isEditando) {
        if (formData.reserva_destinatario_manual === "clinica" && !formData.clinica_id) {
          throw new Error("Selecione uma clinica para preparar a mensagem manual.");
        }
        if (formData.reserva_destinatario_manual === "tutor" && !formData.tutor_id) {
          throw new Error("Selecione um tutor para preparar a mensagem manual.");
        }
      }
      if (!isEditando && formData.marcar_como_reserva) {
        const prazoHoras = Number(formData.reserva_prazo_horas);
        if (!Number.isFinite(prazoHoras) || prazoHoras < 0.5 || prazoHoras > 72) {
          throw new Error("Informe um prazo entre 0,5 e 72 horas para confirmação da reserva.");
        }
        const prazoConfirmacao = new Date(formData.reserva_prazo_confirmacao);
        if (Number.isNaN(prazoConfirmacao.getTime())) {
          throw new Error("Informe um prazo valido para confirmacao da reserva.");
        }
        if (prazoConfirmacao.getTime() <= Date.now()) {
          throw new Error("O prazo de confirmacao da reserva deve estar no futuro.");
        }
        if (prazoConfirmacao.getTime() >= inicio.getTime()) {
          throw new Error("O prazo de confirmacao deve ser anterior ao horario reservado.");
        }
      }

      const duracaoEfetiva = obterDuracaoServicoSelecionado();
      const fim = new Date(inicio.getTime() + duracaoEfetiva * 60000);

      const validacaoHorario = validarHorarioAgendamento(
        inicio,
        fim,
        agendaSemanal,
        agendaFeriados,
        agendaExcecoes
      );
      let confirmarAgendaFechada = false;
      if (!validacaoHorario.valido) {
        const motivo = validacaoHorario.motivo || "Agenda fechada para este horario.";
        const inicioOriginal = isEditando ? parseAgendamentoInicio(agendamento) : null;
        const fimOriginal = isEditando && agendamento?.fim
          ? new Date(String(agendamento.fim).replace(" ", "T")) : null;
        const excecaoExistente = Boolean(
          isEditando && agendamento?.excecao_agenda_fechada_ativa &&
          inicioOriginal?.getTime() === inicio.getTime() &&
          fimOriginal?.getTime() === fim.getTime()
        );
        if (!excecaoExistente) {
          if (!isAdmin || !motivoAgendaFechadaConfirmavel(motivo)) {
            throw new Error(motivo);
          }
          const confirmou = await confirmarAgendamentoAgendaFechadaAdmin(motivo);
          if (!confirmou) return;
          confirmarAgendaFechada = true;
        }
      }

      let pacienteId = formData.paciente_id ? parseInt(formData.paciente_id, 10) : NaN;
      let tutorId = formData.tutor_id ? parseInt(formData.tutor_id, 10) : NaN;

      if (!Number.isFinite(pacienteId) && !permiteSemPacienteTutor) {
        if (formData.tutor_id) {
          throw new Error("Selecione um animal do tutor escolhido ou cadastre um novo animal.");
        }
        throw new Error("Selecione um animal para o agendamento.");
      }

      let clinicaId = formData.clinica_id ? parseInt(formData.clinica_id, 10) : NaN;
      if (atendimentoDomiciliar) {
        clinicaId = NaN;
        if (!Number.isFinite(tutorId)) {
          throw new Error("Selecione um tutor antes de salvar o atendimento domiciliar.");
        }
        if (!tutorSelecionadoGeorreferenciado) {
          throw new Error("Georreferencie o endereco do tutor antes de salvar o atendimento domiciliar.");
        }
      } else {
        if (!Number.isFinite(clinicaId)) {
          throw new Error("Selecione uma clinica ja cadastrada antes de salvar o agendamento.");
        }
        if (!clinicaSelecionadaGeorreferenciada) {
          throw new Error("Georreferencie a clinica selecionada na tela de Clinicas antes de salvar o agendamento.");
        }
      }

      const entregaMensagemAgenda = construirMensagemAgendaPosCriacao();

      const observacoesOriginais = String(formData.observacoes || "").trim();
      const observacoesAssistente: string[] = [];
      if (!isEditando) {
        if (decisaoAssistente === "aceito") {
          const sugestaoAceita = sugestoesHorario[indiceSugestaoAtual];
          observacoesAssistente.push(
            `[Assistente agenda] sugestao aceita (${indiceSugestaoAtual + 1}/${Math.max(1, sugestoesHorario.length)})`
          );
          if (sugestaoAceita?.inicio) {
            observacoesAssistente.push(
              `[Assistente agenda] horario ofertado: ${String(sugestaoAceita.inicio)}`
            );
          }
        } else if (decisaoAssistente === "sem_opcao") {
          observacoesAssistente.push("[Assistente agenda] horario manual solicitado.");
          observacoesAssistente.push(
            `[Assistente agenda] motivo informado: ${String(motivoSemOpcao || "").trim()}`
          );
          if (isAdmin && excecaoConcedida) {
            observacoesAssistente.push("[Assistente agenda] excecao manual concedida por admin.");
          }
        }
        if (entregaMensagemAgenda?.tipo === "reserva") {
          observacoesAssistente.push(
            `[Reserva manual] prazo de confirmacao: ${entregaMensagemAgenda.prazoLabel}`
          );
          observacoesAssistente.push(
            `[Reserva manual] destinatario: ${entregaMensagemAgenda.destinatarioTipo}`
          );
        }
      }
      const observacoesFinal = [observacoesOriginais, ...observacoesAssistente]
        .filter((item) => String(item || "").trim().length > 0)
        .join("\n");

      const payloadBase = {
        paciente_id: Number.isFinite(pacienteId) ? pacienteId : null,
        tutor_id: Number.isFinite(tutorId) ? tutorId : null,
        clinica_id: Number.isFinite(clinicaId) ? clinicaId : null,
        servico_id: formData.servico_id ? parseInt(formData.servico_id, 10) : null,
        origem_atendimento: formData.origem_atendimento,
        inicio: toApiDateTime(inicio),
        fim: toApiDateTime(fim),
        status: statusFormulario,
        reserva_expira_em: formData.marcar_como_reserva
          ? toApiDateTime(new Date(formData.reserva_prazo_confirmacao))
          : null,
        observacoes: observacoesFinal,
        excecao_operacional_concedida:
          !isEditando && decisaoAssistente === "sem_opcao" && isAdmin && excecaoConcedida,
        motivo_excecao_operacional:
          !isEditando && decisaoAssistente === "sem_opcao" && isAdmin && excecaoConcedida
            ? String(motivoSemOpcao || "").trim()
            : null,
        confirmar_alteracao_servico_hoje: false,
      };

      const servicoOriginalId = String(agendamento?.servico_id ?? "");
      const dataOriginalAgendamento = String(
        agendamento?.data || String(agendamento?.inicio || "").slice(0, 10)
      );
      const horaOriginalAgendamento = String(
        agendamento?.hora || String(agendamento?.inicio || "").slice(11, 16)
      );
      const inicioOriginalIso =
        dataOriginalAgendamento && horaOriginalAgendamento
          ? `${dataOriginalAgendamento}T${horaOriginalAgendamento.padEnd(8, ":00")}`
          : null;
      const atendimentoJaIniciado =
        !!inicioOriginalIso && inicioOriginalIso <= agoraFortalezaIso();
      const alterandoServicoDeHoje =
        isEditando &&
        servicoOriginalId !== String(formData.servico_id || "") &&
        atendimentoJaIniciado;

      if (alterandoServicoDeHoje) {
        if (!isAdmin) {
          throw new Error(
            "Somente administradores podem alterar o servico de um atendimento ja iniciado."
          );
        }
        const confirmouAlteracao = await fortinho.confirm({
          title: "Confirmar alteração do serviço",
          message:
            "Este atendimento já foi iniciado. Deseja confirmar a troca administrativa do serviço? O horário original será preservado.",
          mood: "alert",
          gesture: "open-arms",
          confirmLabel: "Confirmar alteração",
          cancelLabel: "Voltar",
        });
        if (!confirmouAlteracao) {
          return;
        }
        payloadBase.confirmar_alteracao_servico_hoje = true;
      }

      const enviarAgendamento = async (
        confirmarConflitoDeslocamento = false,
        confirmarSlotReservaExpirada = false,
        escopoSobreposicaoConfirmado: string | null = null
      ) => {
        const payload: typeof payloadBase & {
          confirmar_conflito_deslocamento: boolean;
          confirmar_slot_reserva_expirada: boolean;
          confirmar_agenda_fechada?: boolean;
          confirmar_sobreposicao: boolean;
          escopo_sobreposicao_confirmado: string | null;
          motivo_excecao_sobreposicao: string | null;
        } = {
          ...payloadBase,
          confirmar_conflito_deslocamento: confirmarConflitoDeslocamento,
          confirmar_slot_reserva_expirada: confirmarSlotReservaExpirada,
          confirmar_sobreposicao: Boolean(escopoSobreposicaoConfirmado),
          escopo_sobreposicao_confirmado: escopoSobreposicaoConfirmado,
          motivo_excecao_sobreposicao: escopoSobreposicaoConfirmado
            ? motivoSemOpcao.trim() || "Sobreposição exibida e autorizada explicitamente pelo administrador."
            : null,
        };
        if (confirmarAgendaFechada) {
          payload.confirmar_agenda_fechada = true;
        }
        if (isEditando) {
          return api.put(`/agenda/${agendamento.id}`, payload);
        }
        return api.post("/agenda", { ...payload, ...(pedidoWhatsApp ? {
          pedido_whatsapp_id: pedidoWhatsApp.pedido_id, pedido_whatsapp_versao: pedidoWhatsApp.versao,
          pedido_whatsapp_divergencia_confirmada: divergenciasWhatsApp.length > 0 && divergenciaAceita === chaveDivergencia,
        } : {}) });
      };

      let response;
      let confirmouConflitoDeslocamento = excecaoManualAtiva;
      let confirmouRevisaoReservaExpirada = false;
      let escopoSobreposicaoConfirmado: string | null = null;
      for (let tentativa = 0; tentativa < 5 && !response; tentativa += 1) {
        try {
          response = await enviarAgendamento(
            confirmouConflitoDeslocamento,
            confirmouRevisaoReservaExpirada,
            escopoSobreposicaoConfirmado
          );
          continue;
        } catch (error: any) {
          const sobreposicao = error?.response?.data?.detail;
          if (error?.response?.status === 409 && sobreposicao?.codigo === "CONFLITO_SOBREPOSICAO_AGENDA") {
            if (!isAdmin || typeof sobreposicao.escopo !== "string") throw error;
            const confirmou = await fortinho.confirm({
              title: "Autorizar sobreposição de horários",
              message: `${sobreposicao.mensagem}\n\nDeseja manter este horário mesmo com a sobreposição? A autorização ficará registrada neste agendamento.`,
              mood: "alert",
              gesture: "open-arms",
              confirmLabel: "Autorizar sobreposição",
              cancelLabel: "Voltar",
            });
            if (!confirmou) return;
            escopoSobreposicaoConfirmado = sobreposicao.escopo;
            continue;
          }
          const reservaExpirada = extrairReservaExpirada(error);
          if (reservaExpirada && !confirmouRevisaoReservaExpirada) {
            const confirmou = await confirmarRevisaoReservaExpirada(reservaExpirada);
            if (!confirmou) {
              return;
            }
            confirmouRevisaoReservaExpirada = true;
            continue;
          }

        const conflito = extrairConflitoDeslocamento(error);
        if (conflito) {
          if (!isAdmin || confirmouConflitoDeslocamento) {
            throw error;
          }

          const confirmouExcecao = await confirmarExcecaoConflitoAdmin(conflito);
          if (!confirmouExcecao) {
            throw error;
          }
          confirmouConflitoDeslocamento = true;
          continue;
        } else {
          throw error;
        }
        }
      }

      if (!response) {
        throw new Error(
          "Não foi possível concluir o agendamento após as confirmações. Revise o horário e tente novamente."
        );
      }

      // Ao completar uma reserva expirada, volte para a Agenda: a proxima acao
      // obrigatoria e a confirmacao tardia, nao o envio de uma mensagem de alteracao.
      if (entregaMensagemAgenda && !editandoReservaExpirada) {
        setMensagemAgendaCriada({
          ...entregaMensagemAgenda,
          agendamentoId: Number(response?.data?.id) || null,
          servicoNome: entregaMensagemAgenda.servicoNome || (
            String(response?.data?.servico_id) === formData.servico_id
              ? normalizeAgendaWhatsAppServiceName(response?.data?.servico)
              : ""
          ),
        });
        setWhatsappMensagemSelecionado(entregaMensagemAgenda.telefoneSugerido);
        setModeloAgendaSelecionado(entregaMensagemAgenda.modeloSugerido);
        setFeedbackMensagemAgenda("");
        setEnvioAutomaticoStatus("idle");
        envioAutomaticoIdempotencyRef.current = "";
        await onSuccess(response?.data, { manterModalAberto: true });
        return;
      }
      await onSuccess(response?.data);
      if (
        editandoReservaExpirada &&
        Number.isFinite(pacienteId) &&
        Number.isFinite(tutorId)
      ) {
        fortinho.notify({
          title: "Dados da reserva atualizados",
          message:
            "Tutor e animal foram vinculados. Agora use 'Agendar após confirmação tardia' na Agenda para concluir.",
          mood: "happy",
          gesture: "point-right",
          sticky: true,
        });
      }
      onClose();
      setFormData(buildInitialFormData(defaultDate, defaultTime));
      setTutorSelecionado("");
      setSugestoesHorario([]);
      setOfertasPanoramicasConsultadas(false);
      setIndiceSugestaoAtual(0);
      setDecisaoAssistente("pendente");
      setMotivoSemOpcao("");
      setExcecaoConcedida(false);
      setRegistrandoEncerramento(false);
      setItensIgnoradosJanela(0);
      setErroSugestoes("");
      setMensagemSugestoes("");
      setMensagemProximidade("");
      setSugestaoProximidade(null);
    } catch (error: any) {
      const detail = error?.response?.data?.detail ?? error?.message;
      const detailStr = extrairMensagemErro(detail);
      const ofertaInviavel = error?.response?.status === 409 && detail?.codigo === "PRIMEIRA_SAIDA_INVIAVEL";
      if (ofertaInviavel && !isEditando) {
        resetFluxoAssistente();
        setFormData((prev) => ({ ...prev, hora: "" }));
      }
      setErroSalvamento(ofertaInviavel ? `${detailStr} Gere novas ofertas e confirme outro horario.` : detailStr);
      fortinho.notify({
        title: `Erro ao ${isEditando ? "editar" : "criar"} agendamento`,
        message: detailStr,
        mood: "alert",
        gesture: "idle",
        sticky: true,
      });
    } finally {
      setLoading(false);
    }
  };

  return handleSubmit;
}
