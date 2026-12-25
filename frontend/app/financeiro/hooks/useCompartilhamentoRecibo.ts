"use client";

import type { Dispatch, MutableRefObject, SetStateAction } from "react";
import api from "@/lib/axios";
import { formatCalendarDate, operationalTodayDateInput } from "@/lib/calendar-date";
import {
  MODELO_MENSAGEM_RECIBO_AGRUPADO_PADRAO,
  MODELO_MENSAGEM_RECIBO_INDIVIDUAL_PADRAO,
} from "../constantes";
import {
  abrirDownloadBlob,
  abrirMailtoComMensagem,
  abrirWhatsAppComMensagem,
  compartilharArquivoSeDisponivel,
  extrairDetalheErroDownload,
  formatarValor,
  montarQueryString,
} from "../utilitarios";
import type {
  CompartilhamentoReciboState,
  ContatoDestinatario,
  OrdemServico,
  PreviewReciboState,
} from "../tipos";

export interface UseCompartilhamentoReciboParams {
  ordensServico: OrdemServico[];
  obterContatoDestinatarioDaOS: (os: OrdemServico) => ContatoDestinatario;
  validarSelecao: (ids: number[], status: string, opcoes?: { snapshots?: OrdemServico[]; emLote?: boolean }) => Promise<boolean>;
  mensagemReciboIndividualModelo: string;
  setMensagemReciboIndividualModelo: Dispatch<SetStateAction<string>>;
  mensagemReciboAgrupadoModelo: string;
  setMensagemReciboAgrupadoModelo: Dispatch<SetStateAction<string>>;
  textareaMensagemReciboIndividualRef: MutableRefObject<HTMLTextAreaElement | null>;
  textareaMensagemReciboAgrupadoRef: MutableRefObject<HTMLTextAreaElement | null>;
  modalCompartilharRecibo: CompartilhamentoReciboState | null;
  setModalCompartilharRecibo: Dispatch<SetStateAction<CompartilhamentoReciboState | null>>;
  setEnviandoCompartilhamentoRecibo: Dispatch<SetStateAction<boolean>>;
  previewRecibo: PreviewReciboState | null;
  setPreviewRecibo: Dispatch<SetStateAction<PreviewReciboState | null>>;
  setCarregandoPreviewRecibo: Dispatch<SetStateAction<boolean>>;
}

// Recibo das OS recebidas: gera o PDF (GET), abre a previa, baixa, monta a
// mensagem e o assunto a partir dos modelos e compartilha por e-mail ou
// WhatsApp. Antes ficava em page.tsx. O corpo de cada funcao e o mesmo de
// antes; o estado (modal, previa, modelos de mensagem) continua na pagina.
export function useCompartilhamentoRecibo({
  ordensServico,
  obterContatoDestinatarioDaOS,
  validarSelecao,
  mensagemReciboIndividualModelo,
  setMensagemReciboIndividualModelo,
  mensagemReciboAgrupadoModelo,
  setMensagemReciboAgrupadoModelo,
  textareaMensagemReciboIndividualRef,
  textareaMensagemReciboAgrupadoRef,
  modalCompartilharRecibo,
  setModalCompartilharRecibo,
  setEnviandoCompartilhamentoRecibo,
  previewRecibo,
  setPreviewRecibo,
  setCarregandoPreviewRecibo,
}: UseCompartilhamentoReciboParams) {
  const obterContatoCompartilhamento = (ids: number[]) => {
    const selecionadas = ordensServico.filter((os) => ids.includes(os.id));
    const contatosUnicos = Array.from(
      new Map(selecionadas.map((os) => {
        const contato = obterContatoDestinatarioDaOS(os);
        return [contato.chave, contato] as const;
      })).values()
    );
    if (contatosUnicos.length === 1) {
      return contatosUnicos[0];
    }
    return null;
  };

  const montarMensagemCompartilhamentoRecibo = (ids: number[], agrupar: boolean) => {
    const selecionadas = ordensServico.filter((os) => ids.includes(os.id));
    const total = selecionadas.reduce((acc, item) => acc + Number(item.valor_recebido ?? item.valor_final ?? 0), 0);
    const primeiraOS = selecionadas[0];
    const destinatarios = Array.from(
      new Map(selecionadas.map((os) => {
        const contato = obterContatoDestinatarioDaOS(os);
        return [contato.chave, contato] as const;
      })).values()
    );
    const destinatarioTexto =
      destinatarios.length === 1
        ? destinatarios[0].nome_destinatario
        : destinatarios.length > 1
          ? "Multiplos destinatarios"
          : "Nao informado";
    const dataHoje = formatCalendarDate(operationalTodayDateInput());
    const listaOS = selecionadas
      .map(
        (os, index) =>
          `${index + 1}. OS ${os.numero_os} | ${os.paciente || "Paciente"} | ${formatarValor(Number(os.valor_recebido ?? os.valor_final ?? 0))}`
      )
      .join("\n");

    let modelo =
      agrupar || selecionadas.length > 1
        ? mensagemReciboAgrupadoModelo || MODELO_MENSAGEM_RECIBO_AGRUPADO_PADRAO
        : mensagemReciboIndividualModelo || MODELO_MENSAGEM_RECIBO_INDIVIDUAL_PADRAO;

    modelo = modelo
      .replace(/{{\s*destinatario\s*}}/gi, destinatarioTexto)
      .replace(/{{\s*clinica\s*}}/gi, destinatarioTexto)
      .replace(/{{\s*data\s*}}/gi, dataHoje)
      .replace(/{{\s*os_numero\s*}}/gi, primeiraOS?.numero_os || "-")
      .replace(/{{\s*paciente\s*}}/gi, primeiraOS?.paciente || "Nao informado")
      .replace(/{{\s*valor_recebido\s*}}/gi, formatarValor(Number(primeiraOS?.valor_recebido ?? primeiraOS?.valor_final ?? 0)))
      .replace(/{{\s*total_recebido\s*}}/gi, formatarValor(total))
      .replace(/{{\s*quantidade_os\s*}}/gi, String(selecionadas.length))
      .replace(/{{\s*lista_os\s*}}/gi, listaOS || "1. Nenhuma OS selecionada.");

    return modelo;
  };

  const montarAssuntoCompartilhamentoRecibo = (ids: number[], agrupar: boolean) => {
    if (ids.length === 1) {
      const ordem = ordensServico.find((os) => os.id === ids[0]);
      return `Recibo da OS ${ordem?.numero_os || ids[0]}`;
    }
    return agrupar
      ? "Recibo agrupado de ordens de servico recebidas"
      : "Recibos de ordens de servico recebidas";
  };

  const inserirPlaceholderModeloRecibo = (
    placeholder: string,
    tipo: "individual" | "agrupado"
  ) => {
    const textarea =
      tipo === "individual" ? textareaMensagemReciboIndividualRef.current : textareaMensagemReciboAgrupadoRef.current;
    const textoAtual =
      tipo === "individual" ? mensagemReciboIndividualModelo || "" : mensagemReciboAgrupadoModelo || "";

    if (!textarea) {
      if (tipo === "individual") {
        setMensagemReciboIndividualModelo(`${textoAtual}${placeholder}`);
      } else {
        setMensagemReciboAgrupadoModelo(`${textoAtual}${placeholder}`);
      }
      return;
    }

    const inicio = textarea.selectionStart ?? textoAtual.length;
    const fim = textarea.selectionEnd ?? inicio;
    const novoTexto = `${textoAtual.slice(0, inicio)}${placeholder}${textoAtual.slice(fim)}`;
    const novaPosicao = inicio + placeholder.length;

    if (tipo === "individual") {
      setMensagemReciboIndividualModelo(novoTexto);
    } else {
      setMensagemReciboAgrupadoModelo(novoTexto);
    }

    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(novaPosicao, novaPosicao);
    });
  };

  const restaurarModeloMensagemRecibo = (tipo: "individual" | "agrupado") => {
    if (tipo === "individual") {
      setMensagemReciboIndividualModelo(MODELO_MENSAGEM_RECIBO_INDIVIDUAL_PADRAO);
    } else {
      setMensagemReciboAgrupadoModelo(MODELO_MENSAGEM_RECIBO_AGRUPADO_PADRAO);
    }
  };

  const fecharPreviewRecibo = () => {
    setPreviewRecibo((prev) => {
      if (prev?.url) {
        window.URL.revokeObjectURL(prev.url);
      }
      return null;
    });
  };

  const abrirComposerCompartilhamentoRecibo = async (
    canal: "whatsapp" | "email",
    ids: number[],
    agrupar: boolean
  ) => {
    if (ids.length === 0) {
      alert("Selecione ao menos uma OS recebida para compartilhar o recibo.");
      return;
    }

    if (!(await validarSelecao(ids, "Pago"))) return;

    const contato = obterContatoCompartilhamento(ids);
    setModalCompartilharRecibo({
      canal,
      ids,
      agrupar,
      mensagem: montarMensagemCompartilhamentoRecibo(ids, agrupar),
      assunto: montarAssuntoCompartilhamentoRecibo(ids, agrupar),
      telefone: String(contato?.telefone_destinatario || ""),
      email: String(contato?.email_destinatario || ""),
    });
  };

  const obterReciboOSPDF = async (ids: number[], agrupar: boolean) => {
    if (ids.length === 0) {
      alert("Selecione ao menos uma OS recebida para gerar o recibo.");
      return null;
    }
    if (!(await validarSelecao(ids, "Pago"))) return null;

    try {
      const query = montarQueryString({
        os_ids: ids.join(","),
        agrupar: agrupar ? "true" : "false",
      });
      const response = await api.get(`/ordens-servico/relatorios/recibos/pdf${query}`, {
        responseType: "blob",
      });
      const blob = new Blob([response.data], { type: "application/pdf" });
      const disposition = response.headers?.["content-disposition"] as string | undefined;
      const match = disposition?.match(/filename=\"?([^\";]+)\"?/i);
      const filename =
        ids.length === 1
          ? `recibo_os_${ids[0]}.pdf`
          : agrupar
            ? `recibo_os_agrupado_${operationalTodayDateInput()}.pdf`
            : `recibos_os_${operationalTodayDateInput()}.pdf`;
      return { blob, filename: match?.[1] || filename };
    } catch (error: any) {
      console.error("Erro ao gerar recibo PDF:", error);
      const detail = await extrairDetalheErroDownload(error);
      alert(detail || "Erro ao gerar recibo das OS recebidas.");
      return null;
    }
  };

  const baixarReciboOSPDF = async (ids: number[], agrupar: boolean) => {
    const arquivo = await obterReciboOSPDF(ids, agrupar);
    if (!arquivo) return;
    abrirDownloadBlob(arquivo.blob, arquivo.filename);
  };

  const abrirPreviewRecibo = async (ids: number[], agrupar: boolean) => {
    setCarregandoPreviewRecibo(true);
    try {
      const arquivo = await obterReciboOSPDF(ids, agrupar);
      if (!arquivo) return;

      const titulo =
        ids.length === 1
          ? `Previa do recibo da OS ${ordensServico.find((os) => os.id === ids[0])?.numero_os || ids[0]}`
          : agrupar
            ? `Previa do recibo agrupado`
            : `Previa dos recibos selecionados`;

      const url = window.URL.createObjectURL(arquivo.blob);
      setPreviewRecibo((prev) => {
        if (prev?.url) {
          window.URL.revokeObjectURL(prev.url);
        }
        return {
          ids,
          agrupar,
          titulo,
          filename: arquivo.filename,
          url,
          blob: arquivo.blob,
        };
      });
    } finally {
      setCarregandoPreviewRecibo(false);
    }
  };

  const abrirPreviewReciboNovaAba = () => {
    if (!previewRecibo?.url) return;
    window.open(previewRecibo.url, "_blank", "noopener,noreferrer");
  };

  const compartilharReciboPorEmail = async (
    ids: number[],
    agrupar: boolean,
    overrides?: { assunto?: string; mensagem?: string; email?: string }
  ) => {
    const arquivo = await obterReciboOSPDF(ids, agrupar);
    if (!arquivo) return;

    const contato = obterContatoCompartilhamento(ids);
    const subject = String(overrides?.assunto || montarAssuntoCompartilhamentoRecibo(ids, agrupar)).trim();
    const body = String(overrides?.mensagem || montarMensagemCompartilhamentoRecibo(ids, agrupar)).trim();
    const emailDestino = String(overrides?.email || contato?.email_destinatario || "").trim();
    const textoFallback = `${body}\n\nCaso o anexo nao seja compartilhado automaticamente, o PDF foi baixado neste dispositivo para envio manual.`;
    const compartilhado = await compartilharArquivoSeDisponivel(arquivo.blob, arquivo.filename, subject, textoFallback);
    if (compartilhado) return;
    abrirDownloadBlob(arquivo.blob, arquivo.filename);
    abrirMailtoComMensagem(emailDestino, subject, textoFallback);
  };

  const compartilharReciboPorWhatsApp = async (
    ids: number[],
    agrupar: boolean,
    overrides?: { mensagem?: string; telefone?: string }
  ) => {
    const arquivo = await obterReciboOSPDF(ids, agrupar);
    if (!arquivo) return;

    const contato = obterContatoCompartilhamento(ids);
    const title =
      montarAssuntoCompartilhamentoRecibo(ids, agrupar);
    const telefoneDestino = String(overrides?.telefone || contato?.telefone_destinatario || "").trim();
    const mensagem = String(overrides?.mensagem || montarMensagemCompartilhamentoRecibo(ids, agrupar)).trim();
    const textoFallback = `${mensagem}\n\nSe o PDF nao seguir automaticamente, ele foi baixado neste dispositivo para anexar na conversa.`;
    const compartilhado = await compartilharArquivoSeDisponivel(arquivo.blob, arquivo.filename, title, textoFallback);
    if (compartilhado) return;
    abrirDownloadBlob(arquivo.blob, arquivo.filename);
    abrirWhatsAppComMensagem(telefoneDestino, textoFallback);
  };

  const confirmarCompartilhamentoRecibo = async () => {
    if (!modalCompartilharRecibo) return;
    setEnviandoCompartilhamentoRecibo(true);
    try {
      if (modalCompartilharRecibo.canal === "email") {
        await compartilharReciboPorEmail(modalCompartilharRecibo.ids, modalCompartilharRecibo.agrupar, {
          assunto: modalCompartilharRecibo.assunto,
          mensagem: modalCompartilharRecibo.mensagem,
          email: modalCompartilharRecibo.email,
        });
      } else {
        await compartilharReciboPorWhatsApp(modalCompartilharRecibo.ids, modalCompartilharRecibo.agrupar, {
          mensagem: modalCompartilharRecibo.mensagem,
          telefone: modalCompartilharRecibo.telefone,
        });
      }
      setModalCompartilharRecibo(null);
    } finally {
      setEnviandoCompartilhamentoRecibo(false);
    }
  };

  return {
    inserirPlaceholderModeloRecibo,
    restaurarModeloMensagemRecibo,
    fecharPreviewRecibo,
    abrirComposerCompartilhamentoRecibo,
    baixarReciboOSPDF,
    abrirPreviewRecibo,
    abrirPreviewReciboNovaAba,
    confirmarCompartilhamentoRecibo,
  };
}
