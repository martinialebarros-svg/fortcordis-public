"use client";

import type { Dispatch, MutableRefObject, PointerEvent as ReactPointerEvent, SetStateAction } from "react";
import api from "@/lib/axios";
import { extractApiErrorMessage, extractApiErrorMessageSync } from "@/lib/api-error";
import { buildExamMergeKey } from "@/lib/atendimento-form-merge";
import { nowLocalInput } from "@/lib/atendimento-utils";
import { ATENDIMENTO_ATTACHMENT_MAX_SIZE_BYTES } from "../constantes";
import type { Anexo, AtendimentoForm, AttachmentPreview, ConfirmDialogOptions, ExameSolicitacao, PendingExamUpload } from "../tipos";
import { getExameStateKey, isAllowedAttachmentFilename } from "../utilitarios";

export interface UseAnexosAtendimentoParams {
  form: AtendimentoForm;
  setForm: Dispatch<SetStateAction<AtendimentoForm>>;
  formRef: MutableRefObject<AtendimentoForm>;
  selecionado: number | null;
  selecionadoRef: MutableRefObject<number | null>;
  setErro: Dispatch<SetStateAction<string>>;
  setSucesso: Dispatch<SetStateAction<string>>;
  confirmarAcao: (opcoes: ConfirmDialogOptions) => Promise<boolean>;
  saveAtendimento: (mode?: "manual" | "autosave") => Promise<number | null>;
  abrirAtendimento: (id: number) => Promise<void>;
  anexoForm: { tipo: string; descricao: string; url: string; };
  setAnexoForm: Dispatch<SetStateAction<{ tipo: string; descricao: string; url: string; }>>;
  setAnexoArquivos: Dispatch<SetStateAction<File[]>>;
  setUploadingAttachmentKey: Dispatch<SetStateAction<string | null>>;
  setUploadProgressByKey: Dispatch<SetStateAction<Record<string, number | null>>>;
  setOpeningAttachmentId: Dispatch<SetStateAction<number | null>>;
  attachmentPreview: AttachmentPreview | null;
  setAttachmentPreview: Dispatch<SetStateAction<AttachmentPreview | null>>;
  attachmentImageZoom: number;
  setAttachmentImageZoom: Dispatch<SetStateAction<number>>;
  attachmentImageOffset: { x: number; y: number; };
  setAttachmentImageOffset: Dispatch<SetStateAction<{ x: number; y: number; }>>;
  setAttachmentImageDragging: Dispatch<SetStateAction<boolean>>;
  attachmentImagePanRef: MutableRefObject<{ pointerId: number | null; startX: number; startY: number; originX: number; originY: number; }>;
  attachmentPdfPage: number;
  setExamUploadDrafts: Dispatch<SetStateAction<Record<string, PendingExamUpload>>>;
  setExamDropActive: Dispatch<SetStateAction<Record<string, boolean>>>;
  uploadAbortControllersRef: MutableRefObject<Record<string, AbortController>>;
  activeUploadSignaturesRef: MutableRefObject<Set<string>>;
}

// Anexos do atendimento: envio de arquivos (gerais e de resultado de exame),
// rascunhos de envio por exame, links, abertura, visualizacao e exclusao de
// anexos, que antes ficavam em page.tsx. O corpo de cada acao e o mesmo de
// antes. O estado continua na pagina.
export function useAnexosAtendimento({
  form,
  setForm,
  formRef,
  selecionado,
  selecionadoRef,
  setErro,
  setSucesso,
  confirmarAcao,
  saveAtendimento,
  abrirAtendimento,
  anexoForm,
  setAnexoForm,
  setAnexoArquivos,
  setUploadingAttachmentKey,
  setUploadProgressByKey,
  setOpeningAttachmentId,
  attachmentPreview,
  setAttachmentPreview,
  attachmentImageZoom,
  setAttachmentImageZoom,
  attachmentImageOffset,
  setAttachmentImageOffset,
  setAttachmentImageDragging,
  attachmentImagePanRef,
  attachmentPdfPage,
  setExamUploadDrafts,
  setExamDropActive,
  uploadAbortControllersRef,
  activeUploadSignaturesRef,
}: UseAnexosAtendimentoParams) {
  const mergeUploadedAnexo = (anexo: Anexo) => {
    setForm((current) => ({
      ...current,
      anexos: [anexo, ...current.anexos.filter((item) => item.id !== anexo.id)],
      exames: current.exames.map((item) => {
        if (!anexo.exame_id || item.id !== anexo.exame_id) return item;
        return {
          ...item,
          status: item.status === "Solicitado" ? "Em andamento" : item.status,
          data_resultado: item.data_resultado || nowLocalInput(),
        };
      }),
    }));
  };

  const removerAnexoDoFormulario = (anexoId: number) => {
    setForm((current) => ({
      ...current,
      anexos: current.anexos.filter((item) => item.id !== anexoId),
    }));
  };

  const normalizeApiPath = (url: string) => (url.startsWith("/api/v1") ? url.slice("/api/v1".length) : url);

  const resolvePreviewKind = (anexo: Anexo): "image" | "pdf" | null => {
    const mime = (anexo.mime_type || "").toLowerCase();
    const url = (anexo.url || "").toLowerCase();
    if (mime.startsWith("image/") || /\.(png|jpe?g|gif|bmp|webp|svg)(\?|#|$)/i.test(url)) {
      return "image";
    }
    if (mime === "application/pdf" || /\.pdf(\?|#|$)/i.test(url)) {
      return "pdf";
    }
    return null;
  };

  const closeAttachmentPreview = () => {
    if (attachmentPreview?.objectUrl) {
      window.URL.revokeObjectURL(attachmentPreview.objectUrl);
    }
    setAttachmentImageOffset({ x: 0, y: 0 });
    setAttachmentImageDragging(false);
    attachmentImagePanRef.current.pointerId = null;
    setAttachmentPreview(null);
  };

  const resetAttachmentImageView = () => {
    setAttachmentImageZoom(1);
    setAttachmentImageOffset({ x: 0, y: 0 });
    setAttachmentImageDragging(false);
    attachmentImagePanRef.current.pointerId = null;
  };

  const zoomInAttachmentImage = () => {
    setAttachmentImageZoom((current) => Math.min(4, Number((current + 0.25).toFixed(2))));
  };

  const zoomOutAttachmentImage = () => {
    setAttachmentImageZoom((current) => Math.max(0.5, Number((current - 0.25).toFixed(2))));
  };

  const handleAttachmentImagePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (attachmentImageZoom <= 1) return;
    attachmentImagePanRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: attachmentImageOffset.x,
      originY: attachmentImageOffset.y,
    };
    setAttachmentImageDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handleAttachmentImagePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (attachmentImagePanRef.current.pointerId !== event.pointerId) return;
    const deltaX = event.clientX - attachmentImagePanRef.current.startX;
    const deltaY = event.clientY - attachmentImagePanRef.current.startY;
    setAttachmentImageOffset({
      x: attachmentImagePanRef.current.originX + deltaX,
      y: attachmentImagePanRef.current.originY + deltaY,
    });
  };

  const handleAttachmentImagePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (attachmentImagePanRef.current.pointerId !== event.pointerId) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    attachmentImagePanRef.current.pointerId = null;
    setAttachmentImageDragging(false);
  };

  const buildPdfPreviewUrl = (preview: AttachmentPreview | null) => {
    if (!preview) return "";
    const baseUrl = preview.url.split("#")[0];
    return `${baseUrl}#toolbar=0&navpanes=0&scrollbar=1&page=${attachmentPdfPage}`;
  };

  const buildPendingExamUpload = (file: File): PendingExamUpload => {
    const isImage = file.type.startsWith("image/");
    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    return {
      file,
      previewUrl: isImage ? window.URL.createObjectURL(file) : null,
      kind: isImage ? "image" : isPdf ? "pdf" : "other",
    };
  };

  const clearExamUploadDraft = (key: string) => {
    setExamUploadDrafts((prev) => {
      const current = prev[key];
      if (current?.previewUrl) {
        window.URL.revokeObjectURL(current.previewUrl);
      }
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const setExamUploadDraftFile = (key: string, file: File) => {
    setExamUploadDrafts((prev) => {
      const current = prev[key];
      if (current?.previewUrl) {
        window.URL.revokeObjectURL(current.previewUrl);
      }
      return {
        ...prev,
        [key]: buildPendingExamUpload(file),
      };
    });
  };

  const clearExamDropState = (key: string) => {
    setExamDropActive((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const resolveExamIdForUpload = async (index: number) => {
    const examAtual = formRef.current.exames[index];
    if (!examAtual) return null;
    if (examAtual.id) return examAtual.id;

    const lookupKey = buildExamMergeKey(examAtual);
    const atendimentoId = await saveAtendimento("manual");
    if (!atendimentoId) return null;

    if (typeof window !== "undefined") {
      await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));
    }

    const isMatch = (item: ExameSolicitacao) => {
      const sameCatalogo = Number(item.catalogo_exame_id || 0) === Number(examAtual.catalogo_exame_id || 0);
      const sameNome = (item.tipo_exame || "").trim().toLowerCase() === (examAtual.tipo_exame || "").trim().toLowerCase();
      return buildExamMergeKey(item) === lookupKey || (sameCatalogo && sameNome);
    };

    let synced = formRef.current.exames.find((item) => item.id && isMatch(item));
    if (!synced?.id) {
      await abrirAtendimento(Number(atendimentoId));
      synced = formRef.current.exames.find((item) => item.id && isMatch(item));
    }
    return synced?.id || null;
  };

  const uploadArquivoResultadoExame = async (index: number, file: File) => {
    const examAtual = formRef.current.exames[index];
    if (!examAtual) return;
    if (!(examAtual.tipo_exame || "").trim()) {
      setErro("Informe o nome do exame antes de anexar o arquivo.");
      return;
    }
    const uploadKey = `exame-${index}`;
    const exameId = await resolveExamIdForUpload(index);
    if (!exameId) {
      setErro("Nao foi possivel salvar o exame para anexar o arquivo.");
      return;
    }

    const uploadConcluido = await uploadAnexoArquivo(file, {
      exameId,
      tipo: "resultado_exame",
      descricao: `Arquivo de resultado: ${examAtual.tipo_exame || "Exame"}`,
      uploadKey,
    });
    if (uploadConcluido) {
      clearExamUploadDraft(getExameStateKey(examAtual));
      clearExamDropState(getExameStateKey(examAtual));
    }
  };

  const uploadArquivosResultadoExame = async (index: number, files: File[]) => {
    const arquivosValidos = files.filter(Boolean);
    if (arquivosValidos.length === 0) return;
    const examAtual = formRef.current.exames[index];
    if (!examAtual) return;
    if (!(examAtual.tipo_exame || "").trim()) {
      setErro("Informe o nome do exame antes de anexar os arquivos.");
      return;
    }

    const exameId = await resolveExamIdForUpload(index);
    if (!exameId) {
      setErro("Nao foi possivel salvar o exame para anexar os arquivos.");
      return;
    }

    let enviados = 0;
    for (const file of arquivosValidos) {
      const uploadConcluido = await uploadAnexoArquivo(file, {
        exameId,
        tipo: "resultado_exame",
        descricao: `Arquivo de resultado: ${examAtual.tipo_exame || "Exame"}`,
        uploadKey: `exame-${index}`,
      });
      if (!uploadConcluido) {
        break;
      }
      enviados += 1;
    }
    clearExamUploadDraft(getExameStateKey(examAtual));
    clearExamDropState(getExameStateKey(examAtual));

    // uploadAnexoArquivo ja mostrou o motivo especifico do arquivo que
    // interrompeu o lote (tamanho, extensao, rede) - sem isto, o vet ve so
    // essa mensagem pontual e presume que apenas aquele arquivo ficou de
    // fora, quando na verdade o lote parou ali e os demais nunca chegaram a
    // ser tentados.
    const naoTentados = arquivosValidos.length - enviados - 1;
    if (naoTentados > 0) {
      setErro(
        (atual) =>
          `${atual} (${naoTentados} de ${arquivosValidos.length} arquivo(s) do lote nao chegaram a ser enviados.)`
      );
    }
  };

  const cancelarUploadAnexo = (uploadKey: string) => {
    const controller = uploadAbortControllersRef.current[uploadKey];
    if (!controller) return;
    controller.abort();
  };

  const buildUploadSignature = (atendimentoId: number, uploadKey: string, file: File) =>
    `${atendimentoId}|${uploadKey}|${file.name}|${file.size}|${file.lastModified}`;

  const uploadAnexoArquivo = async (
    file: File,
    options?: {
      exameId?: number | null;
      evolucaoId?: number | null;
      tipo?: string;
      descricao?: string;
      uploadKey?: string;
      skipReset?: boolean;
    }
  ): Promise<boolean> => {
    if (!selecionado) {
      setErro("Salve o atendimento antes de enviar arquivos.");
      return false;
    }
    if (!isAllowedAttachmentFilename(file.name)) {
      setErro("Tipo de arquivo nao permitido. Use: .jpeg, .jpg, .pdf, .png, .webp");
      return false;
    }
    if (file.size > ATENDIMENTO_ATTACHMENT_MAX_SIZE_BYTES) {
      setErro("Arquivo excede o limite de 25MB");
      return false;
    }

    const uploadKey =
      options?.uploadKey ||
      (options?.exameId
        ? `exame-${options.exameId}`
        : options?.evolucaoId
          ? `adendo-${options.evolucaoId}`
          : "geral");
    const uploadSignature = buildUploadSignature(selecionado, uploadKey, file);
    if (activeUploadSignaturesRef.current.has(uploadSignature)) {
      setSucesso("Upload ja esta em andamento para este arquivo.");
      setErro("");
      return false;
    }

    activeUploadSignaturesRef.current.add(uploadSignature);
    const formData = new FormData();
    formData.append("arquivo", file);
    formData.append("tipo", options?.tipo || anexoForm.tipo || "documento");
    formData.append("descricao", options?.descricao || anexoForm.descricao || "");
    if (options?.exameId) {
      formData.append("exame_id", String(options.exameId));
    }
    if (options?.evolucaoId) {
      formData.append("evolucao_id", String(options.evolucaoId));
    }

    try {
      setUploadingAttachmentKey(uploadKey);
      setUploadProgressByKey((prev) => ({ ...prev, [uploadKey]: null }));
      const uploadAbortController = new AbortController();
      uploadAbortControllersRef.current[uploadKey] = uploadAbortController;
      const response = await api.post(`/atendimentos/${selecionado}/anexos/upload`, formData, {
        signal: uploadAbortController.signal,
        onUploadProgress: (progressEvent) => {
          const total = progressEvent.total;
          const nextValue =
            typeof total === "number" && total > 0
              ? Math.max(0, Math.min(100, Math.round((progressEvent.loaded * 100) / total)))
              : null;
          setUploadProgressByKey((prev) => {
            if (prev[uploadKey] === nextValue) return prev;
            return { ...prev, [uploadKey]: nextValue };
          });
        },
      });
      if (selecionadoRef.current !== selecionado || formRef.current.paciente_id !== form.paciente_id) return false;
      mergeUploadedAnexo(response.data);
      const deduplicado = response?.data?.deduplicado === true;
      if (deduplicado) {
        setSucesso(
          options?.exameId
            ? "Arquivo ja estava vinculado a este exame."
            : "Arquivo ja estava anexado neste atendimento."
        );
      } else {
        setSucesso(options?.exameId ? "Arquivo vinculado ao exame com sucesso." : "Arquivo anexado com sucesso.");
      }
      if (!options?.exameId && !options?.skipReset) {
        setAnexoArquivos([]);
        setAnexoForm((current) => ({ ...current, descricao: "", url: "" }));
      }
      setErro("");
      return true;
    } catch (e: any) {
      const isCanceled =
        e?.code === "ERR_CANCELED" ||
        e?.name === "CanceledError" ||
        (typeof e?.message === "string" && /cancel/i.test(e.message));
      if (isCanceled) {
        setSucesso("Upload cancelado.");
        setErro("");
        return false;
      }
      setErro(extractApiErrorMessageSync(e, "Erro ao enviar arquivo."));
      return false;
    } finally {
      setUploadingAttachmentKey(null);
      setUploadProgressByKey((prev) => {
        if (!(uploadKey in prev)) return prev;
        const next = { ...prev };
        delete next[uploadKey];
        return next;
      });
      if (uploadAbortControllersRef.current[uploadKey]) {
        delete uploadAbortControllersRef.current[uploadKey];
      }
      activeUploadSignaturesRef.current.delete(uploadSignature);
    }
  };

  const uploadArquivosAnexoGeral = async (files: File[]) => {
    const arquivosValidos = files.filter(Boolean);
    if (arquivosValidos.length === 0) return;

    let enviados = 0;
    for (const file of arquivosValidos) {
      const uploadConcluido = await uploadAnexoArquivo(file, {
        tipo: anexoForm.tipo,
        descricao: anexoForm.descricao,
        skipReset: true,
      });
      if (!uploadConcluido) {
        break;
      }
      enviados += 1;
    }
    setAnexoArquivos([]);
    setAnexoForm((current) => ({ ...current, descricao: "", url: "" }));

    // uploadAnexoArquivo ja mostrou o motivo especifico do arquivo que
    // interrompeu o lote (tamanho, extensao, rede, cancelamento) - sem isto, o
    // vet ve so essa mensagem pontual e presume que apenas aquele arquivo
    // ficou de fora, quando na verdade o lote parou ali e os demais nunca
    // chegaram a ser tentados.
    const naoTentados = arquivosValidos.length - enviados - 1;
    if (naoTentados > 0) {
      setErro(
        (atual) =>
          `${atual} (${naoTentados} de ${arquivosValidos.length} arquivo(s) do lote nao chegaram a ser enviados.)`
      );
    }
  };

  const adicionarLinkAnexo = async () => {
    if (!selecionado || !anexoForm.url.trim()) return;
    try {
      const response = await api.post(`/atendimentos/${selecionado}/anexos`, {
        ...anexoForm,
        nome_original: anexoForm.url.split("/").pop() || "",
      });
      mergeUploadedAnexo(response.data);
      setAnexoForm({ tipo: "imagem", descricao: "", url: "" });
      setSucesso("Link anexado com sucesso.");
      setErro("");
    } catch (e: any) {
      setErro(extractApiErrorMessageSync(e, "Erro ao adicionar link do anexo."));
    }
  };

  const abrirAnexo = async (anexo: Anexo, mode: "preview" | "download" = "preview") => {
    if (!anexo) return;
    const previewKind = resolvePreviewKind(anexo);

    if (anexo.download_url) {
      try {
        setOpeningAttachmentId(anexo.id);
        const response = await api.get(normalizeApiPath(anexo.download_url), {
          responseType: "blob",
        });
        const blob = response.data instanceof Blob ? response.data : new Blob([response.data], { type: anexo.mime_type || "application/octet-stream" });
        const blobUrl = window.URL.createObjectURL(blob);
        if (mode === "preview" && previewKind) {
          setAttachmentPreview({
            anexo,
            url: blobUrl,
            title: anexo.nome_original || anexo.tipo,
            kind: previewKind,
            objectUrl: blobUrl,
          });
        } else {
          const link = document.createElement("a");
          link.href = blobUrl;
          link.download = anexo.nome_original || `anexo_${anexo.id}`;
          document.body.appendChild(link);
          link.click();
          link.remove();
          window.setTimeout(() => window.URL.revokeObjectURL(blobUrl), 60_000);
        }
      } catch (e: any) {
        // Versao async: numa resposta blob, error.response.data e um Blob (nao
        // tem detail/message), e a versao sincrona nao sabe ler isso - cai
        // para error.message, o texto tecnico generico do axios, perdendo o
        // motivo real que o backend devolveu (ex.: "Arquivo nao encontrado no
        // armazenamento."). Mesma versao ja usada nas outras chamadas blob
        // deste arquivo (PDF de documento/receita/exames).
        setErro(await extractApiErrorMessage(e, "Erro ao abrir anexo."));
      } finally {
        setOpeningAttachmentId(null);
      }
      return;
    }

    if (anexo.url) {
      if (mode === "preview" && previewKind) {
        setAttachmentPreview({
          anexo,
          url: anexo.url,
          title: anexo.nome_original || anexo.tipo,
          kind: previewKind,
          objectUrl: null,
        });
        return;
      }
      window.open(anexo.url, "_blank", "noopener,noreferrer");
    }
  };

  const excluirAnexo = async (anexo: Anexo) => {
    if (
      typeof window !== "undefined" &&
      !(await confirmarAcao({
        titulo: "Excluir anexo?",
        descricao: "Excluir este anexo definitivamente? O arquivo original nao podera ser recuperado.",
        variante: "destructive",
        confirmLabel: "Excluir",
      }))
    ) {
      return;
    }
    try {
      await api.delete(`/atendimentos/anexos/${anexo.id}`);
      if (attachmentPreview?.anexo.id === anexo.id) {
        closeAttachmentPreview();
      }
      removerAnexoDoFormulario(anexo.id);
      setSucesso("Anexo removido com sucesso.");
      setErro("");
    } catch (e: any) {
      setErro(extractApiErrorMessageSync(e, "Erro ao excluir anexo."));
    }
  };

  return {
    resolvePreviewKind,
    closeAttachmentPreview,
    resetAttachmentImageView,
    zoomInAttachmentImage,
    zoomOutAttachmentImage,
    handleAttachmentImagePointerDown,
    handleAttachmentImagePointerMove,
    handleAttachmentImagePointerUp,
    buildPdfPreviewUrl,
    clearExamUploadDraft,
    setExamUploadDraftFile,
    clearExamDropState,
    uploadArquivoResultadoExame,
    uploadArquivosResultadoExame,
    cancelarUploadAnexo,
    uploadAnexoArquivo,
    uploadArquivosAnexoGeral,
    adicionarLinkAnexo,
    abrirAnexo,
    excluirAnexo,
  };
}
