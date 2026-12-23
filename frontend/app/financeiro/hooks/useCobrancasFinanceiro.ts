"use client";

import type { Dispatch, MutableRefObject, SetStateAction } from "react";
import api from "@/lib/axios";
import { formatCalendarDate, operationalTodayDateInput } from "@/lib/calendar-date";
import { MODELO_MENSAGEM_COBRANCA_PADRAO } from "../constantes";
import type { GrupoCobrancaDestinatario } from "../tipos";
import {
  criarIdempotencyKeyWhatsApp,
  extrairDetalheErroDownload,
  formatarData,
  formatarValor,
  montarQueryString,
  valorEmAbertoOS,
} from "../utilitarios";

export interface UseCobrancasFinanceiroParams {
  mensagemCobrancaModelo: string;
  setMensagemCobrancaModelo: Dispatch<SetStateAction<string>>;
  textareaMensagemRef: MutableRefObject<HTMLTextAreaElement | null>;
  setEnviandoWhatsAppOficialOsId: Dispatch<SetStateAction<number | null>>;
  setEnviandoWhatsAppOficialGrupoKey: Dispatch<SetStateAction<string | null>>;
  loadingOrdens: boolean;
  cobrancasDesatualizadas: boolean;
  falhasCarregamento: string[];
  totalGrupos: number;
  filtroStatusOS: string;
  filtroOrigemAtendimentoOS: string;
  filtroClinicaOS: string;
  filtroServicoOS: string;
  filtroTipoHorarioOS: string;
  filtroDataInicio: string;
  filtroDataFim: string;
  buscaTransacoes: string;
}

// Cobrancas: monta a mensagem de cobranca a partir do modelo, insere
// variaveis e restaura o modelo, copia a mensagem, envia a cobranca pelo
// WhatsApp oficial e baixa o relatorio de pendencias em PDF. Antes ficava em
// page.tsx. O corpo de cada funcao e o mesmo de antes; o estado (modelo da
// mensagem, filtros, grupos) continua na pagina.
export function useCobrancasFinanceiro({
  mensagemCobrancaModelo,
  setMensagemCobrancaModelo,
  textareaMensagemRef,
  setEnviandoWhatsAppOficialOsId,
  setEnviandoWhatsAppOficialGrupoKey,
  loadingOrdens,
  cobrancasDesatualizadas,
  falhasCarregamento,
  totalGrupos,
  filtroStatusOS,
  filtroOrigemAtendimentoOS,
  filtroClinicaOS,
  filtroServicoOS,
  filtroTipoHorarioOS,
  filtroDataInicio,
  filtroDataFim,
  buscaTransacoes,
}: UseCobrancasFinanceiroParams) {
  const montarLinhasPendentes = (grupo: GrupoCobrancaDestinatario) => {
    const ordensPendentes = grupo.ordens.filter((os) => os.status === "Pendente");
    return ordensPendentes.map(
      (os, index) =>
        `${index + 1}. OS ${os.numero_os} | ${formatarData(os.data_atendimento)} | ${os.servico || "Servico"} | ` +
        `Tutor: ${os.tutor || "Nao informado"} | Pet: ${os.paciente || "Nao informado"} | ${formatarValor(valorEmAbertoOS(os))}`
    );
  };

  const preencherMensagemCobranca = (grupo: GrupoCobrancaDestinatario) => {
    const hoje = formatCalendarDate(operationalTodayDateInput());
    const linhasOS = montarLinhasPendentes(grupo);
    const listaOS = linhasOS.length > 0 ? linhasOS.join("\n") : "1. Nenhuma OS pendente.";

    let mensagem = (mensagemCobrancaModelo || "").trim() || MODELO_MENSAGEM_COBRANCA_PADRAO;

    mensagem = mensagem
      .replace(/{{\s*destinatario\s*}}/gi, grupo.nome_destinatario)
      .replace(/{{\s*clinica\s*}}/gi, grupo.nome_destinatario)
      .replace(/{{\s*data\s*}}/gi, hoje)
      .replace(/{{\s*lista_os\s*}}/gi, listaOS)
      .replace(/{{\s*total_pendente\s*}}/gi, formatarValor(grupo.total_pendente));

    if (mensagem.includes("________")) {
      mensagem = mensagem.replace(/________/g, grupo.nome_destinatario);
    }
    if (mensagem.includes("___/___/___")) {
      mensagem = mensagem.replace(/___\/___\/___/g, hoje);
    }

    if (/R\$\s*valor total das OS pendentes/gi.test(mensagem)) {
      mensagem = mensagem.replace(/R\$\s*valor total das OS pendentes/gi, formatarValor(grupo.total_pendente));
    }

    if (/OS numero da os/gi.test(mensagem)) {
      mensagem = mensagem.replace(/^.*OS numero da os.*$/gim, listaOS);
    } else if (!/{{\s*lista_os\s*}}/gi.test(mensagem) && !mensagem.includes(listaOS)) {
      mensagem = `${mensagem}\n\n${listaOS}`;
    }

    return mensagem;
  };

  const restaurarModeloMensagem = () => {
    setMensagemCobrancaModelo(MODELO_MENSAGEM_COBRANCA_PADRAO);
  };

  const inserirPlaceholderNoModelo = (placeholder: string) => {
    const textarea = textareaMensagemRef.current;
    const textoAtual = mensagemCobrancaModelo || "";

    if (!textarea) {
      setMensagemCobrancaModelo(`${textoAtual}${placeholder}`);
      return;
    }

    const inicio = textarea.selectionStart ?? textoAtual.length;
    const fim = textarea.selectionEnd ?? inicio;
    const novoTexto = `${textoAtual.slice(0, inicio)}${placeholder}${textoAtual.slice(fim)}`;
    const novaPosicao = inicio + placeholder.length;

    setMensagemCobrancaModelo(novoTexto);

    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(novaPosicao, novaPosicao);
    });
  };

  const enviarCobrancaWhatsApp = async (grupo: GrupoCobrancaDestinatario) => {
    const ordensPendentes = grupo.ordens.filter((os) => os.status === "Pendente");
    if (ordensPendentes.length === 0) {
      alert("Nao ha OS pendente neste grupo para enviar.");
      return;
    }
    if (ordensPendentes.length === 1) {
      const ordem = ordensPendentes[0];
      if (!confirm(`Enviar pelo WhatsApp oficial a cobrança da OS ${ordem.numero_os}?`)) return;

      setEnviandoWhatsAppOficialOsId(ordem.id);
      try {
        await api.post(`/ordens-servico/${ordem.id}/whatsapp/cobranca`, {
          idempotency_key: criarIdempotencyKeyWhatsApp("cobranca", ordem.id),
        });
        alert("Cobrança enviada pelo WhatsApp oficial da Fort Cordis.");
      } catch (error) {
        const detail = (error as { response?: { data?: { detail?: string } } }).response?.data?.detail;
        alert(detail || "Erro ao enviar a cobrança pelo WhatsApp oficial.");
      } finally {
        setEnviandoWhatsAppOficialOsId(null);
      }
      return;
    }

    if (!confirm(`Enviar uma unica cobranca oficial com ${ordensPendentes.length} OS para ${grupo.nome_destinatario}?`)) {
      return;
    }
    setEnviandoWhatsAppOficialGrupoKey(grupo.chave);
    try {
      await api.post("/ordens-servico/whatsapp/cobranca-agrupada", {
        os_ids: ordensPendentes.map((os) => os.id),
        idempotency_key: criarIdempotencyKeyWhatsApp("cobranca-agrupada", ordensPendentes[0].id),
      });
      alert("Cobranca consolidada enviada pelo WhatsApp oficial da Fort Cordis.");
    } catch (error) {
      const detail = (error as { response?: { data?: { detail?: string } } }).response?.data?.detail;
      alert(detail || "Erro ao enviar a cobranca consolidada pelo WhatsApp oficial.");
    } finally {
      setEnviandoWhatsAppOficialGrupoKey(null);
    }
  };

  const copiarMensagemCobranca = async (grupo: GrupoCobrancaDestinatario) => {
    const mensagem = preencherMensagemCobranca(grupo);
    try {
      await navigator.clipboard.writeText(mensagem);
      alert(`Mensagem de cobranca copiada para ${grupo.nome_destinatario}.`);
    } catch (_err) {
      alert("Nao foi possivel copiar automaticamente. Tente novamente.");
    }
  };
  const baixarRelatorioPendenciasPDF = async (grupo?: GrupoCobrancaDestinatario) => {
    if (loadingOrdens || cobrancasDesatualizadas || falhasCarregamento.includes("Cobrancas")) return;
    if (totalGrupos === 0) {
      alert("Nao ha pendencias para gerar relatorio.");
      return;
    }

    try {
      const mensagemRelatorio = grupo ? preencherMensagemCobranca(grupo) : undefined;

      const query = montarQueryString({
        status: filtroStatusOS !== "todos" ? filtroStatusOS : "Pendente",
        origem_atendimento: filtroOrigemAtendimentoOS !== "todos" ? filtroOrigemAtendimentoOS : undefined,
        destinatario_chave: grupo?.chave,
        clinica_id: filtroClinicaOS !== "todos" ? filtroClinicaOS : undefined,
        servico_id: filtroServicoOS !== "todos" ? filtroServicoOS : undefined,
        tipo_horario: filtroTipoHorarioOS !== "todos" ? filtroTipoHorarioOS : undefined,
        data_inicio: filtroDataInicio || undefined,
        data_fim: filtroDataFim || undefined,
        search: buscaTransacoes || undefined,
        mensagem: mensagemRelatorio,
      });

      const response = await api.get(`/ordens-servico/relatorios/pendencias/pdf${query}`, {
        responseType: "blob",
      });
      const blob = new Blob([response.data], { type: "application/pdf" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      const disposition = response.headers?.["content-disposition"] as string | undefined;
      const match = disposition?.match(/filename=\"?([^\";]+)\"?/i);
      const sufixoClinica = (grupo?.nome_destinatario || "")
        .toLowerCase()
        .replace(/\s+/g, "_")
        .replace(/[^a-z0-9_]/g, "")
        .slice(0, 40);
      const fallback = sufixoClinica
        ? `relatorio_cobranca_${sufixoClinica}_${operationalTodayDateInput()}.pdf`
        : `relatorio_cobranca_pendencias_${operationalTodayDateInput()}.pdf`;
      link.href = url;
      link.download = match?.[1] || fallback;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error: any) {
      console.error("Erro ao baixar relatorio PDF:", error);
      const detail = await extrairDetalheErroDownload(error);
      alert(detail || "Erro ao gerar relatorio PDF de pendencias.");
    }
  };

  return {
    restaurarModeloMensagem,
    inserirPlaceholderNoModelo,
    enviarCobrancaWhatsApp,
    copiarMensagemCobranca,
    baixarRelatorioPendenciasPDF,
  };
}
