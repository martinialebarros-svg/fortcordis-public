"use client";

// Busca das ofertas de horário do assistente da janela de novo agendamento
// ("Gerar melhor oferta"). Antes ficava dentro de NovoAgendamentoModal.tsx;
// o texto da função é o mesmo.

import type { Dispatch, MutableRefObject, SetStateAction } from "react";
import api from "@/lib/axios";
import type { resolverPreferenciaAgenda } from "@/lib/agenda-preferencias";
import type {
  AssistenteDecisao,
  AssistenteOfertaResponse,
  ClinicaOption,
  FormDataAgenda,
  SugestaoHorarioItem,
  SugestaoProximidadeResponse,
} from "./tipos";
import { LIMITE_MINUTOS_PROXIMIDADE, clinicaTemGeorreferenciamento } from "./utilitarios";

interface EntradaBuscarSugestoesHorario {
  agendamento: any;
  clinicas: ClinicaOption[];
  setCarregandoSugestoes: Dispatch<SetStateAction<boolean>>;
  setSugestoesHorario: Dispatch<SetStateAction<SugestaoHorarioItem[]>>;
  setOfertasPanoramicasConsultadas: Dispatch<SetStateAction<boolean>>;
  setErroSugestoes: Dispatch<SetStateAction<string>>;
  setErroSalvamento: Dispatch<SetStateAction<string>>;
  setIndiceOfertaEmValidacao: Dispatch<SetStateAction<number | null>>;
  setMensagemSugestoes: Dispatch<SetStateAction<string>>;
  setIndiceSugestaoAtual: Dispatch<SetStateAction<number>>;
  setDecisaoAssistente: Dispatch<SetStateAction<AssistenteDecisao>>;
  setMotivoSemOpcao: Dispatch<SetStateAction<string>>;
  setExcecaoConcedida: Dispatch<SetStateAction<boolean>>;
  setItensIgnoradosJanela: Dispatch<SetStateAction<number>>;
  setSugestaoProximidade: Dispatch<SetStateAction<SugestaoProximidadeResponse | null>>;
  dataContatoAssistente: string;
  sequenciaConsultaOfertasRef: MutableRefObject<number>;
  intervaloSugestaoMinutos: number;
  preferenciaResolvida: ReturnType<typeof resolverPreferenciaAgenda>;
  formData: FormDataAgenda;
  isEditando: boolean;
  atendimentoDomiciliar: boolean;
  hojeLocalIso: () => string;
  tutorSelecionadoGeorreferenciado: boolean;
  obterDuracaoServicoSelecionado: () => number;
}

export function useBuscarSugestoesHorario({
  agendamento,
  clinicas,
  setCarregandoSugestoes,
  setSugestoesHorario,
  setOfertasPanoramicasConsultadas,
  setErroSugestoes,
  setErroSalvamento,
  setIndiceOfertaEmValidacao,
  setMensagemSugestoes,
  setIndiceSugestaoAtual,
  setDecisaoAssistente,
  setMotivoSemOpcao,
  setExcecaoConcedida,
  setItensIgnoradosJanela,
  setSugestaoProximidade,
  dataContatoAssistente,
  sequenciaConsultaOfertasRef,
  intervaloSugestaoMinutos,
  preferenciaResolvida,
  formData,
  isEditando,
  atendimentoDomiciliar,
  hojeLocalIso,
  tutorSelecionadoGeorreferenciado,
  obterDuracaoServicoSelecionado,
}: EntradaBuscarSugestoesHorario) {
  const buscarSugestoesHorario = async () => {
    if (preferenciaResolvida.erro) {
      setErroSugestoes(preferenciaResolvida.erro);
      return;
    }
    const consultaId = ++sequenciaConsultaOfertasRef.current;
    setDecisaoAssistente("pendente");
    setMotivoSemOpcao("");
    setExcecaoConcedida(false);
    setMensagemSugestoes("");
    setErroSugestoes("");
    setErroSalvamento("");
    setIndiceOfertaEmValidacao(null);
    setSugestoesHorario([]);
    setOfertasPanoramicasConsultadas(false);

    const clinicaId = Number.parseInt(formData.clinica_id || "", 10);
    const tutorId = Number.parseInt(formData.tutor_id || "", 10);
    if (atendimentoDomiciliar) {
      if (!Number.isFinite(tutorId)) {
        setErroSugestoes("Selecione um tutor georreferenciado para sugerir horarios.");
        return;
      }
      if (!tutorSelecionadoGeorreferenciado) {
        setErroSugestoes("Georreferencie o tutor selecionado antes de gerar sugestoes de horario.");
        return;
      }
    } else {
      if (!Number.isFinite(clinicaId)) {
        setErroSugestoes("Selecione uma clinica cadastrada para sugerir horarios.");
        return;
      }
      const clinicaAtual = clinicas.find((item) => item.id === clinicaId) || null;
      if (!clinicaTemGeorreferenciamento(clinicaAtual)) {
        setErroSugestoes("Georreferencie a clinica selecionada antes de gerar sugestoes de horario.");
        return;
      }
    }
    if (!formData.servico_id) {
      setErroSugestoes("Selecione o servico para sugerir horarios operacionais com duracao correta.");
      return;
    }

    const dataSelecionada = String(formData.data || "").trim();

    try {
      setCarregandoSugestoes(true);
      const dataContato = !isEditando ? (dataContatoAssistente || hojeLocalIso()) : undefined;
      const response = await api.post<AssistenteOfertaResponse>("/agenda/assistente/ofertas", {
        origem_atendimento: formData.origem_atendimento,
        clinica_id: atendimentoDomiciliar ? null : clinicaId,
        tutor_id: atendimentoDomiciliar ? tutorId : null,
        data: dataSelecionada || null,
        data_contato: dataContato,
        servico_id: formData.servico_id ? parseInt(formData.servico_id, 10) : null,
        duracao_minutos: obterDuracaoServicoSelecionado(),
        intervalo_minutos: intervaloSugestaoMinutos,
        preferencia: preferenciaResolvida.preferencia,
        limite: 8,
        perfil_deslocamento: "comercial",
        limite_minutos: LIMITE_MINUTOS_PROXIMIDADE,
        ignorar_agendamento_id: isEditando ? agendamento?.id : null,
      });

      if (consultaId !== sequenciaConsultaOfertasRef.current) return;

      const dados = response?.data || null;
      const panorama = dados?.panorama_ofertas || null;
      const items = Array.isArray(panorama?.items) ? panorama.items : [];
      const motivo = String(panorama?.motivo || "").trim();
      const itensIgnorados = Number(panorama?.itens_ignorados_janela || 0);
      setItensIgnoradosJanela(itensIgnorados);
      setSugestoesHorario(items);
      setOfertasPanoramicasConsultadas(true);
      setIndiceSugestaoAtual(0);
      setDecisaoAssistente("pendente");
      setMotivoSemOpcao("");
      if (dados?.sugestao_proximidade) {
        setSugestaoProximidade(dados.sugestao_proximidade);
      }

      const mensagemOrquestrada = String(dados?.mensagem_panorama || "").trim();
      if (items.length === 0) {
        setDecisaoAssistente("pendente");
        setMensagemSugestoes(
          mensagemOrquestrada ||
            motivo ||
            "Nenhum horario operacional encontrado para essa data. Ajuste os filtros e gere novas ofertas antes de registrar recusa."
        );
      } else if (items.every((item) => !item.anterior && !item.proximo)) {
        setMensagemSugestoes(
          mensagemOrquestrada ||
            "Nao ha agendamentos vizinhos nesta data; por isso o deslocamento pode aparecer como 0 min."
        );
      } else if (mensagemOrquestrada) {
        setMensagemSugestoes(mensagemOrquestrada);
      }
    } catch (error: any) {
      if (consultaId !== sequenciaConsultaOfertasRef.current) return;
      const detail = error?.response?.data?.detail;
      setErroSugestoes(typeof detail === "string" ? detail : "Falha ao buscar sugestoes de horario.");
    } finally {
      if (consultaId === sequenciaConsultaOfertasRef.current) setCarregandoSugestoes(false);
    }
  };

  return buscarSugestoesHorario;
}
