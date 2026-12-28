"use client";

// Sugestão de data por proximidade da janela de novo agendamento: consulta a
// API, monta a mensagem do assistente e, quando cabe, pergunta se a
// recepção quer usar a data sugerida. Antes ficava dentro de
// NovoAgendamentoModal.tsx; o texto da função é o mesmo.

import type { Dispatch, MutableRefObject, SetStateAction } from "react";
import api from "@/lib/axios";
import type { useFortinho } from "@/components/fortinho/FortinhoProvider";
import type { resolverPreferenciaAgenda } from "@/lib/agenda-preferencias";
import type {
  AssistenteDecisao,
  ClinicaOption,
  FormDataAgenda,
  SugestaoHorarioItem,
  SugestaoProximidadeResponse,
  TutorOption,
  TutorPanoramaData,
} from "./tipos";
import {
  COOLDOWN_POPUP_PROXIMIDADE_MS,
  LIMITE_ESTENDIDO_EXTRA_MIN,
  LIMITE_MINUTOS_PROXIMIDADE,
  clinicaTemGeorreferenciamento,
  detalharComposicaoDeslocamento,
  getDiaRelativo,
  toBrDate,
} from "./utilitarios";

interface EntradaSugestaoProximidade {
  agendamento: any;
  fortinho: ReturnType<typeof useFortinho>;
  clinicas: ClinicaOption[];
  tutorSelecionado: string;
  tutorPanorama: TutorPanoramaData | null;
  setSugestoesHorario: Dispatch<SetStateAction<SugestaoHorarioItem[]>>;
  setOfertasPanoramicasConsultadas: Dispatch<SetStateAction<boolean>>;
  setErroSugestoes: Dispatch<SetStateAction<string>>;
  setMensagemSugestoes: Dispatch<SetStateAction<string>>;
  setIndiceSugestaoAtual: Dispatch<SetStateAction<number>>;
  setDecisaoAssistente: Dispatch<SetStateAction<AssistenteDecisao>>;
  setMotivoSemOpcao: Dispatch<SetStateAction<string>>;
  setExcecaoConcedida: Dispatch<SetStateAction<boolean>>;
  setItensIgnoradosJanela: Dispatch<SetStateAction<number>>;
  setMensagemProximidade: Dispatch<SetStateAction<string>>;
  setSugestaoProximidade: Dispatch<SetStateAction<SugestaoProximidadeResponse | null>>;
  dataContatoAssistente: string;
  popupProximidadeHistoricoRef: MutableRefObject<Record<string, number>>;
  sequenciaConsultaProximidadeRef: MutableRefObject<number>;
  intervaloSugestaoMinutos: number;
  preferenciaResolvida: ReturnType<typeof resolverPreferenciaAgenda>;
  formData: FormDataAgenda;
  setFormData: Dispatch<SetStateAction<FormDataAgenda>>;
  isEditando: boolean;
  atendimentoDomiciliar: boolean;
  excecaoManualAtiva: boolean;
  hojeLocalIso: () => string;
  tutorSelecionadoOption: TutorOption | null;
  tutorSelecionadoGeorreferenciado: boolean;
  obterDuracaoServicoSelecionado: () => number;
  buscarSugestoesOperacionais: (
    dataBaseBusca: string
  ) => Promise<{ items: SugestaoHorarioItem[]; motivo: string; itensIgnorados: number }>;
}

export function useSugestaoProximidade({
  agendamento,
  fortinho,
  clinicas,
  tutorSelecionado,
  tutorPanorama,
  setSugestoesHorario,
  setOfertasPanoramicasConsultadas,
  setErroSugestoes,
  setMensagemSugestoes,
  setIndiceSugestaoAtual,
  setDecisaoAssistente,
  setMotivoSemOpcao,
  setExcecaoConcedida,
  setItensIgnoradosJanela,
  setMensagemProximidade,
  setSugestaoProximidade,
  dataContatoAssistente,
  popupProximidadeHistoricoRef,
  sequenciaConsultaProximidadeRef,
  intervaloSugestaoMinutos,
  preferenciaResolvida,
  formData,
  setFormData,
  isEditando,
  atendimentoDomiciliar,
  excecaoManualAtiva,
  hojeLocalIso,
  tutorSelecionadoOption,
  tutorSelecionadoGeorreferenciado,
  obterDuracaoServicoSelecionado,
  buscarSugestoesOperacionais,
}: EntradaSugestaoProximidade) {
  const buscarSugestaoProximidade = async (clinicaId: string, dataISO: string) => {
    if (preferenciaResolvida.erro) return;
    const clinicaIdNum = Number.parseInt(clinicaId, 10);
    const tutorIdNum = Number.parseInt(formData.tutor_id || "", 10);
    if (!Number.isFinite(clinicaIdNum)) {
      if (!atendimentoDomiciliar) {
        setMensagemProximidade("");
        setSugestaoProximidade(null);
        return;
      }
    }
    if (!dataISO) {
      setMensagemProximidade("Selecione a data para ativar o assistente inteligente de proximidade.");
      setSugestaoProximidade(null);
      return;
    }
    if (atendimentoDomiciliar) {
      if (!Number.isFinite(tutorIdNum)) {
        setMensagemProximidade("Selecione um tutor georreferenciado para ativar a sugestao de proximidade.");
        setSugestaoProximidade(null);
        return;
      }
      if (!tutorSelecionadoGeorreferenciado) {
        setMensagemProximidade(
          "Georreferencie o endereco do tutor antes de consultar sugestoes de proximidade para o atendimento domiciliar."
        );
        setSugestaoProximidade(null);
        return;
      }
    } else {
      const clinicaAtual = clinicas.find((item) => item.id === clinicaIdNum) || null;
      if (!clinicaTemGeorreferenciamento(clinicaAtual)) {
        setMensagemProximidade(
          "Georreferencie o endereco da clinica na tela de Clinicas antes de consultar sugestoes de proximidade."
        );
        setSugestaoProximidade(null);
        return;
      }
    }
    const consultaId = ++sequenciaConsultaProximidadeRef.current;

    try {
      const dataContato = !isEditando ? (dataContatoAssistente || hojeLocalIso()) : undefined;
      const response = await api.post<SugestaoProximidadeResponse>("/agenda/sugestao-proximidade", {
        origem_atendimento: formData.origem_atendimento,
        clinica_id: atendimentoDomiciliar ? null : clinicaIdNum,
        tutor_id: atendimentoDomiciliar ? tutorIdNum : null,
        data: dataISO,
        data_contato: dataContato,
        servico_id: formData.servico_id ? Number.parseInt(formData.servico_id, 10) : null,
        duracao_minutos: obterDuracaoServicoSelecionado(),
        intervalo_minutos: intervaloSugestaoMinutos,
        preferencia: preferenciaResolvida.preferencia,
        limite_sugestoes_operacionais: 8,
        perfil_deslocamento: "comercial",
        limite_minutos: LIMITE_MINUTOS_PROXIMIDADE,
        ignorar_agendamento_id: isEditando ? agendamento?.id : null,
      });
      if (consultaId !== sequenciaConsultaProximidadeRef.current) {
        return;
      }

      const data = response?.data || null;
      setSugestaoProximidade(data);
      const mensagem = String(data?.mensagem || "").trim();

      const item = data?.item;
      if (!data?.sugerir || !item) {
        setMensagemProximidade(mensagem || "Assistente inteligente sem sugestao para os dados atuais.");
        return;
      }

      const limiteBase = Number(data?.limite_minutos || LIMITE_MINUTOS_PROXIMIDADE);
      const duracao = Number(item?.duracao_deslocamento_min || 0);
      const duracaoAnterior = Number(item?.duracao_deslocamento_anterior_min || 0);
      const duracaoProximo = Number(item?.duracao_deslocamento_proximo_min || 0);
      const detalheComposicao = detalharComposicaoDeslocamento(
        duracao,
        duracaoAnterior,
        duracaoProximo,
        item?.clinica_destino || undefined,
        item?.clinica_anterior || undefined,
        item?.clinica_posterior || undefined,
        Boolean(item?.ha_agendamento_anterior),
        Boolean(item?.ha_agendamento_posterior)
      );

      const dataSugerida = String(item?.data || dataISO || "").trim();
      const horaSugerida = String(item?.inicio || "").trim();
      const clinicaSugerida = String(item?.clinica || "").trim();
      const nomeTutorAtual = String(tutorPanorama?.tutor?.nome || tutorSelecionadoOption?.nome || tutorSelecionado || "").trim();
      const clinicaDestino = String(
        atendimentoDomiciliar
          ? data?.destino_operacional || item?.destino_operacional || item?.clinica_destino || (nomeTutorAtual ? `Domicilio de ${nomeTutorAtual}` : "Atendimento domiciliar")
          : clinicas.find((c) => String(c?.id || "") === String(clinicaIdNum))?.nome ||
              data?.destino_operacional ||
              item?.destino_operacional ||
              item?.clinica_destino ||
              ""
      ).trim();
      const mesmoDestino = !!clinicaDestino && clinicaDestino === clinicaSugerida;
      const detalheHora = horaSugerida ? ` às ${horaSugerida}` : "";
      const dataSugeridaBr = toBrDate(dataSugerida) || dataSugerida;
      const diaRelativo = getDiaRelativo(dataSugerida);
      const dataSugeridaContexto = diaRelativo ? `${dataSugeridaBr} (${diaRelativo})` : dataSugeridaBr;
      const resumoHorario = `${dataSugeridaContexto}${detalheHora}`.trim() || "a data e o horário sugeridos";
      const acimaDoLimite = duracao > limiteBase || Boolean(data?.acima_do_limite);
      const politicaDistanteBaixa =
        Boolean(data?.politica_oferta?.distante_base) &&
        Boolean(data?.politica_oferta?.baixa_frequencia);
      const dataPreferencial = Boolean(item?.data_preferencial);
      const textoDeslocamento =
        clinicaDestino && !mesmoDestino
          ? `e a composicao do deslocamento para ${clinicaDestino} é de ${detalheComposicao}`
          : `com composicao estimada de deslocamento em ${detalheComposicao}`;
      const textoBase = `Encontramos uma opção melhor de horário para reduzir deslocamento. Temos um atendimento ${
        clinicaSugerida ? `de referencia em ${clinicaSugerida}` : "proximo"
      } no dia ${resumoHorario} ${textoDeslocamento}.`;
      const mensagemAssistente = acimaDoLimite
        ? `${textoBase} (limite configurado: ${limiteBase} min).`
        : `${textoBase} Esse deslocamento está dentro do limite configurado de ${limiteBase} min.`;
      const mensagemFinal = mensagem || mensagemAssistente;
      setMensagemProximidade(mensagemFinal);

      // Com a excecao concedida o admin ja decidiu por data/hora manual: manter
      // o texto informativo, mas sem interromper com o popup de aplicar horario.
      if (excecaoManualAtiva) {
        return;
      }

      if (politicaDistanteBaixa && !dataPreferencial) {
        return;
      }

      const limiteEstendido = limiteBase + LIMITE_ESTENDIDO_EXTRA_MIN;
      if (!Number.isFinite(duracao) || duracao <= 0 || duracao > limiteEstendido) {
        return;
      }

      const chavePopup = [
        formData.origem_atendimento,
        String(atendimentoDomiciliar ? tutorIdNum : clinicaIdNum),
        String(clinicaIdNum),
        String(formData.servico_id || ""),
        String(item?.agendamento_id || ""),
        String(item?.data || ""),
        String(item?.inicio || ""),
      ].join("|");
      const agora = Date.now();
      const ultimo = popupProximidadeHistoricoRef.current[chavePopup] || 0;
      if (agora - ultimo < COOLDOWN_POPUP_PROXIMIDADE_MS) {
        return;
      }
      popupProximidadeHistoricoRef.current[chavePopup] = agora;

      const mensagemPopup = acimaDoLimite
        ? [
            "Sugestão de proximidade acima do limite:",
            "",
            mensagemFinal,
            "",
            "Posso aplicar esse horário?",
          ].join("\n")
        : [
            "Sugestão inteligente de proximidade:",
            "",
            mensagemFinal,
            "",
            "Posso aplicar esse horário?",
          ].join("\n");
      const confirmou = await fortinho.confirm({
        title: acimaDoLimite
          ? "Sugestao de proximidade acima do limite"
          : "Sugestao inteligente de proximidade",
        message: mensagemPopup,
        confirmLabel: "Aplicar horario",
        cancelLabel: "Manter como esta",
        mood: acimaDoLimite ? "alert" : "thinking",
        gesture: "point-right",
      });
      if (consultaId !== sequenciaConsultaProximidadeRef.current) return;

      if (confirmou && dataSugerida) {
        try {
          const { items, itensIgnorados } = await buscarSugestoesOperacionais(dataSugerida);
          if (consultaId !== sequenciaConsultaProximidadeRef.current) return;
          setItensIgnoradosJanela(itensIgnorados);
          setSugestoesHorario(items);
          setOfertasPanoramicasConsultadas(true);
          setIndiceSugestaoAtual(0);
          setMotivoSemOpcao("");
          setExcecaoConcedida(false);
          if (items.length === 0) {
            setDecisaoAssistente("pendente");
            setMensagemSugestoes(
              "Sem ofertas aderentes para a data sugerida por proximidade. Ajuste os filtros e gere novas ofertas antes de registrar recusa."
            );
            return;
          }
          setDecisaoAssistente("pendente");

          const candidatosRelacionados = items.filter(
            (cand) => Number(cand?.anterior?.agendamento_id || 0) === Number(item?.agendamento_id || 0)
          );

          const origemBusca = (candidatosRelacionados.length > 0 ? candidatosRelacionados : items).slice();

          const itemAlternativo = origemBusca.find((cand) => {
            const [dataCand, horaCand] = String(cand?.inicio || "").split(" ");
            if (!dataCand || !horaCand) return false;
            return dataCand !== dataSugerida || horaCand !== horaSugerida;
          });

          if (itemAlternativo?.inicio) {
            const [dataAplicacao, horaAplicacao] = String(itemAlternativo.inicio || "").split(" ");
            if (dataAplicacao && horaAplicacao) {
              setFormData((prev) => ({
                ...prev,
                data: dataAplicacao,
                hora: horaAplicacao,
              }));
              setErroSugestoes("");
              setMensagemSugestoes(
                `Horario operacional aplicado automaticamente: ${horaAplicacao}. Revise o panorama de ofertas antes de registrar aceite ou recusa.`
              );
              return;
            }
          }

          setFormData((prev) => ({
            ...prev,
            data: dataSugerida,
            hora: "",
          }));
          setErroSugestoes("");
          setMensagemSugestoes(
            items.length > 0
              ? "Data de proximidade aplicada. Revise o panorama completo de ofertas e registre aceite ou recusa."
              : "Data de proximidade aplicada. Clique em Sugerir horarios para encontrar um horario operacional."
          );
        } catch {
          if (consultaId !== sequenciaConsultaProximidadeRef.current) return;
          setFormData((prev) => ({
            ...prev,
            data: dataSugerida,
            hora: "",
          }));
          setErroSugestoes("");
          setMensagemSugestoes(
            "Data de proximidade aplicada. Nao foi possivel aplicar horario automaticamente agora."
          );
        }
      }
    } catch {
      if (consultaId !== sequenciaConsultaProximidadeRef.current) {
        return;
      }
      setMensagemProximidade("Nao foi possivel consultar sugestoes de proximidade agora.");
      setSugestaoProximidade(null);
    }
  };

  return buscarSugestaoProximidade;
}
