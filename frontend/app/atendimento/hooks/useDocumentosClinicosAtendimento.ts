"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type MutableRefObject,
  type SetStateAction,
} from "react";
import { validarPdfDocumento, iniciarDownloadDocumento, reconciliarDocumentoSalvo, documentoPersistido as exigirDocumentoPersistido } from "@/lib/atendimento-documentos";
import { extractApiErrorMessage, extractApiErrorMessageSync } from "@/lib/api-error";
import { parseDownloadFilename } from "@/lib/atendimento-utils";
import type { AtendimentoForm, ConfirmDialogOptions, DocumentoAtendimento, DocumentoAtendimentoForm, DocumentoAtendimentoTemplate, DocumentoTemplateForm } from "../tipos";
import { emptyDocumentoAtendimentoForm, emptyDocumentoTemplateForm, extrairVariaveisNaoResolvidas, hydrateDocumentoForm, hydrateDocumentoTemplateForm, serializeAtendimentoSnapshot } from "../utilitarios";
import api from "@/lib/axios";

export interface UseDocumentosClinicosAtendimentoParams {
  selecionadoRef: MutableRefObject<number | null>;
  formRef: MutableRefObject<AtendimentoForm>;
  lastPersistedSnapshotRef: MutableRefObject<string>;
  setForm: Dispatch<SetStateAction<AtendimentoForm>>;
  setErro: Dispatch<SetStateAction<string>>;
  setSucesso: Dispatch<SetStateAction<string>>;
  setHistoricoEdicoesRevision: Dispatch<SetStateAction<number>>;
  saveAtendimento: (mode?: "manual" | "autosave") => Promise<number | null>;
  confirmarAcao: (opcoes: ConfirmDialogOptions) => Promise<boolean>;
}

// Documentos clinicos do atendimento e modelos de documento: estado e acoes
// que antes ficavam em page.tsx. O corpo de cada acao e o mesmo de antes.
export function useDocumentosClinicosAtendimento({
  selecionadoRef,
  formRef,
  lastPersistedSnapshotRef,
  setForm,
  setErro,
  setSucesso,
  setHistoricoEdicoesRevision,
  saveAtendimento,
  confirmarAcao,
}: UseDocumentosClinicosAtendimentoParams) {
  const [documentTemplates, setDocumentTemplates] = useState<DocumentoAtendimentoTemplate[]>([]);
  const [documentoTemplateSelecionado, setDocumentoTemplateSelecionado] = useState("");
  const [documentoPdfDownload, setDocumentoPdfDownload] = useState<{ url: string; filename: string; atendimentoId: number } | null>(null);
  const documentosRequestRef = useRef(0);
  useEffect(() => () => {
    if (documentoPdfDownload) window.URL.revokeObjectURL(documentoPdfDownload.url);
  }, [documentoPdfDownload]);
  const [documentoClinicoForm, setDocumentoClinicoForm] = useState<DocumentoAtendimentoForm>(emptyDocumentoAtendimentoForm());
  const [documentoTemplateForm, setDocumentoTemplateForm] = useState<DocumentoTemplateForm>(emptyDocumentoTemplateForm());
  const [showDocumentoTemplateEditor, setShowDocumentoTemplateEditor] = useState(false);
  const [salvandoDocumentoClinico, setSalvandoDocumentoClinico] = useState(false);
  const [salvandoDocumentoTemplate, setSalvandoDocumentoTemplate] = useState(false);
  const [gerandoDocumentoPdfId, setGerandoDocumentoPdfId] = useState<number | null>(null);
  // Guard sincrono para criar/salvar documento clinico: setSalvandoDocumentoClinico
  // so vira true DEPOIS do primeiro await (obterAtendimentoIdParaDocumento pode
  // disparar um saveAtendimento("manual") inteiro) - nesse intervalo o botao
  // continua habilitado e um duplo clique cria dois documentos. Um ref e
  // sincrono: e verdadeiro imediatamente, sem esperar o proximo render.
  const documentoClinicoEmVooRef = useRef(false);

  const carregarDocumentoTemplates = async () => {
    try {
      const response = await api.get("/atendimentos/documentos/templates?include_inactive=1");
      setDocumentTemplates(response.data?.templates || []);
      return response.data?.templates || [];
    } catch (e: any) {
      setErro(extractApiErrorMessageSync(e, "Erro ao carregar templates de documentos."));
      return [];
    }
  };

  const mergeDocumentoClinico = (documento: DocumentoAtendimento) => {
    if (selecionadoRef.current !== documento.atendimento_id) return;
    setHistoricoEdicoesRevision((value) => value + 1);
    setForm((current) => ({
      ...current,
      documentos: [documento, ...current.documentos.filter((item) => item.id !== documento.id)],
    }));
  };

  const recarregarDocumentosAtendimento = async (atendimentoId: number) => {
    const requestId = ++documentosRequestRef.current;
    const response = await api.get(`/atendimentos/${atendimentoId}/documentos`);
    const documentos = (response.data?.documentos || []) as DocumentoAtendimento[];
    if (requestId === documentosRequestRef.current && selecionadoRef.current === atendimentoId) {
      setForm((current) => ({ ...current, documentos }));
    }
    return documentos;
  };

  const obterAtendimentoIdParaDocumento = async (persistirContexto = false) => {
    // Documento tem versao e persistencia proprias. Uma edicao pendente na
    // consulta ou receita nao pode impedir o salvamento do documento existente.
    if (selecionadoRef.current && (!persistirContexto || serializeAtendimentoSnapshot(formRef.current) === lastPersistedSnapshotRef.current)) return selecionadoRef.current;
    return saveAtendimento("manual");
  };

  const selecionarDocumentoClinico = (documento: DocumentoAtendimento) => {
    setDocumentoClinicoForm(hydrateDocumentoForm(documento));
    setDocumentoTemplateSelecionado(documento.template_id ? String(documento.template_id) : "");
    setErro("");
  };

  const novoDocumentoClinicoLivre = () => {
    setDocumentoClinicoForm(emptyDocumentoAtendimentoForm());
    setDocumentoTemplateSelecionado("");
    setErro("");
  };

  const documentoVariaveisNaoResolvidas = useMemo(
    () => extrairVariaveisNaoResolvidas(`${documentoClinicoForm.titulo} ${documentoClinicoForm.corpo}`),
    [documentoClinicoForm.titulo, documentoClinicoForm.corpo]
  );

  const criarDocumentoClinicoDeTemplate = async () => {
    if (!documentoTemplateSelecionado) {
      setErro("Selecione um template de documento.");
      return null;
    }
    if (documentoClinicoEmVooRef.current) return null;
    documentoClinicoEmVooRef.current = true;
    setSalvandoDocumentoClinico(true);

    try {
      const atendimentoId = await obterAtendimentoIdParaDocumento(true);
      if (!atendimentoId) return null;

      const response = await api.post(`/atendimentos/${atendimentoId}/documentos`, {
        template_id: Number(documentoTemplateSelecionado),
      });
      const documento = response.data as DocumentoAtendimento;
      mergeDocumentoClinico(documento);
      const documentosAtualizados = await recarregarDocumentosAtendimento(atendimentoId);
      const documentoPersistido = exigirDocumentoPersistido(documentosAtualizados, documento.id);
      setDocumentoClinicoForm(hydrateDocumentoForm(documentoPersistido));
      const variaveisVazias = documento.variaveis_vazias || [];
      setSucesso(
        variaveisVazias.length
          ? `Documento criado a partir do template. Atencao: ${variaveisVazias.join(", ")} estava(m) vazio(s) no cadastro - revise o texto antes de gerar o PDF.`
          : "Documento criado a partir do template."
      );
      setErro("");
      return documentoPersistido;
    } catch (e: any) {
      setErro(extractApiErrorMessageSync(e, "Erro ao criar documento."));
      return null;
    } finally {
      setSalvandoDocumentoClinico(false);
      documentoClinicoEmVooRef.current = false;
    }
  };

  const salvarDocumentoClinico = async (options?: { quiet?: boolean }) => {
    const titulo = documentoClinicoForm.titulo.trim();
    const corpo = documentoClinicoForm.corpo.trim();
    if (!titulo || !corpo) {
      setErro("Preencha titulo e corpo do documento.");
      return null;
    }
    if (documentoClinicoEmVooRef.current) return null;
    documentoClinicoEmVooRef.current = true;
    setSalvandoDocumentoClinico(true);

    try {
      if (documentoClinicoForm.id && documentoClinicoForm.atendimento_id !== selecionadoRef.current) {
        throw new Error("Este documento pertence a outro atendimento. Reabra o documento correto.");
      }
      const atendimentoId = await obterAtendimentoIdParaDocumento();
      if (!atendimentoId) return null;

      const payload = {
        template_id: documentoClinicoForm.template_id || undefined,
        titulo,
        corpo,
        versao: documentoClinicoForm.versao,
      };
      const response = documentoClinicoForm.id
        ? await api.put(`/atendimentos/${atendimentoId}/documentos/${documentoClinicoForm.id}`, payload)
        : await api.post(`/atendimentos/${atendimentoId}/documentos`, payload);
      const documento = response.data as DocumentoAtendimento;
      mergeDocumentoClinico(documento);
      const documentosAtualizados = await recarregarDocumentosAtendimento(atendimentoId);
      const documentoPersistido = exigirDocumentoPersistido(documentosAtualizados, documento.id);
      if (selecionadoRef.current === atendimentoId) {
        setDocumentoClinicoForm((atual) => reconciliarDocumentoSalvo(atual, documentoClinicoForm, hydrateDocumentoForm(documentoPersistido)));
      }
      if (!options?.quiet) {
        setSucesso("Documento salvo com sucesso.");
      }
      setErro("");
      return documentoPersistido;
    } catch (e: any) {
      setErro(extractApiErrorMessageSync(e, "Erro ao salvar documento."));
      return null;
    } finally {
      setSalvandoDocumentoClinico(false);
      documentoClinicoEmVooRef.current = false;
    }
  };

  const baixarPdfDocumentoClinico = async (documento?: DocumentoAtendimento) => {
    let documentoParaPdf: DocumentoAtendimento | null = documento || null;
    const editandoMesmoDocumento = documentoParaPdf && documentoClinicoForm.id === documentoParaPdf.id;
    if (!documentoParaPdf || editandoMesmoDocumento) {
      documentoParaPdf = await salvarDocumentoClinico({ quiet: true });
    }
    if (!documentoParaPdf?.id) return;

    const variaveisNaoResolvidasPdf = extrairVariaveisNaoResolvidas(
      `${documentoParaPdf.titulo} ${documentoParaPdf.corpo}`
    );
    if (
      variaveisNaoResolvidasPdf.length > 0 &&
      !(await confirmarAcao({
        titulo: "Variaveis nao reconhecidas no documento",
        descricao: `O documento "${documentoParaPdf.titulo}" ainda tem ${variaveisNaoResolvidasPdf.length} variavel(is) nao reconhecida(s) (${variaveisNaoResolvidasPdf.join(", ")}). Gerar o PDF assim mesmo?`,
        confirmLabel: "Gerar assim mesmo",
      }))
    ) {
      return;
    }

    try {
      setGerandoDocumentoPdfId(documentoParaPdf.id);
      const response = await api.get(
        `/atendimentos/${documentoParaPdf.atendimento_id}/documentos/${documentoParaPdf.id}/pdf`,
        {
          responseType: "blob",
          params: { impressao: Date.now(), versao: documentoParaPdf.versao },
        }
      );
      const filename = parseDownloadFilename(
        response.headers?.["content-disposition"],
        `documento_atendimento_${documentoParaPdf.atendimento_id}_${documentoParaPdf.id}.pdf`
      );
      const blob = response.data as Blob;
      await validarPdfDocumento(blob);
      const downloadUrl = window.URL.createObjectURL(blob);
      setDocumentoPdfDownload({ url: downloadUrl, filename, atendimentoId: documentoParaPdf.atendimento_id });
      iniciarDownloadDocumento(downloadUrl, filename);

      const documentosAtualizados = await recarregarDocumentosAtendimento(documentoParaPdf.atendimento_id);
      const documentoPersistido = exigirDocumentoPersistido(documentosAtualizados, documentoParaPdf.id);
      if (selecionadoRef.current === documentoParaPdf.atendimento_id) {
        const enviado = { ...documentoClinicoForm, id: documentoParaPdf.id };
        setDocumentoClinicoForm((atual) => reconciliarDocumentoSalvo(atual, enviado, hydrateDocumentoForm(documentoPersistido)));
      }
      setSucesso("PDF recebido; download solicitado ao navegador. Use Abrir PDF para conferir o arquivo.");
      setErro("");
    } catch (e: any) {
      setErro(await extractApiErrorMessage(e, "Falha ao gerar o PDF do documento."));
    } finally {
      setGerandoDocumentoPdfId(null);
    }
  };

  const excluirDocumentoClinico = async (documento: DocumentoAtendimento) => {
    if (
      !(await confirmarAcao({
        titulo: "Arquivar documento?",
        descricao: `Arquivar o documento "${documento.titulo}"? O texto sera preservado e podera ser restaurado.`,
        variante: "destructive",
        confirmLabel: "Arquivar",
      }))
    ) {
      return;
    }
    try {
      await api.delete(`/atendimentos/${documento.atendimento_id}/documentos/${documento.id}`, { params: { versao: documento.versao } });
      await recarregarDocumentosAtendimento(documento.atendimento_id);
      if (documentoClinicoForm.id === documento.id) {
        setDocumentoClinicoForm(emptyDocumentoAtendimentoForm());
      }
      setSucesso("Documento arquivado. O texto permanece disponivel em Arquivados.");
      setErro("");
    } catch (e: any) {
      setErro(extractApiErrorMessageSync(e, "Erro ao arquivar documento."));
    }
  };

  const restaurarDocumentoClinico = async (documento: DocumentoAtendimento) => {
    try {
      await api.post(`/atendimentos/${documento.atendimento_id}/documentos/${documento.id}/restaurar`, { versao: documento.versao });
      await recarregarDocumentosAtendimento(documento.atendimento_id);
      setSucesso("Documento restaurado.");
      setErro("");
    } catch (e: any) {
      setErro(extractApiErrorMessageSync(e, "Erro ao restaurar documento."));
    }
  };

  const editarDocumentoTemplate = (template: DocumentoAtendimentoTemplate) => {
    setDocumentoTemplateForm(hydrateDocumentoTemplateForm(template));
    setShowDocumentoTemplateEditor(true);
  };

  const resetDocumentoTemplateForm = () => {
    setDocumentoTemplateForm(emptyDocumentoTemplateForm());
  };

  const salvarDocumentoTemplate = async () => {
    if (!documentoTemplateForm.nome.trim() || !documentoTemplateForm.titulo_padrao.trim() || !documentoTemplateForm.corpo_template.trim()) {
      setErro("Preencha nome, titulo e corpo do template.");
      return;
    }

    try {
      setSalvandoDocumentoTemplate(true);
      const payload = {
        nome: documentoTemplateForm.nome,
        tipo: documentoTemplateForm.tipo || "documento",
        titulo_padrao: documentoTemplateForm.titulo_padrao,
        corpo_template: documentoTemplateForm.corpo_template,
        ordem: documentoTemplateForm.ordem ? Number(documentoTemplateForm.ordem) : 0,
        ativo: documentoTemplateForm.ativo,
      };
      if (documentoTemplateForm.id) {
        await api.put(`/atendimentos/documentos/templates/${documentoTemplateForm.id}`, payload);
        setSucesso("Template de documento atualizado.");
      } else {
        await api.post("/atendimentos/documentos/templates", payload);
        setSucesso("Template de documento criado.");
      }
      await carregarDocumentoTemplates();
      resetDocumentoTemplateForm();
      setErro("");
    } catch (e: any) {
      setErro(extractApiErrorMessageSync(e, "Erro ao salvar template de documento."));
    } finally {
      setSalvandoDocumentoTemplate(false);
    }
  };

  const toggleDocumentoTemplate = async (template: DocumentoAtendimentoTemplate) => {
    try {
      if (Number(template.ativo ?? 1) === 1) {
        await api.delete(`/atendimentos/documentos/templates/${template.id}`);
        setSucesso("Template de documento desativado.");
      } else {
        await api.post(`/atendimentos/documentos/templates/${template.id}/restaurar`);
        setSucesso("Template de documento reativado.");
      }
      await carregarDocumentoTemplates();
      setErro("");
    } catch (e: any) {
      setErro(extractApiErrorMessageSync(e, "Erro ao alterar template de documento."));
    }
  };

  return {
    documentTemplates,
    documentoTemplateSelecionado,
    setDocumentoTemplateSelecionado,
    documentoPdfDownload,
    documentoClinicoForm,
    setDocumentoClinicoForm,
    documentoTemplateForm,
    setDocumentoTemplateForm,
    showDocumentoTemplateEditor,
    setShowDocumentoTemplateEditor,
    salvandoDocumentoClinico,
    salvandoDocumentoTemplate,
    gerandoDocumentoPdfId,
    carregarDocumentoTemplates,
    recarregarDocumentosAtendimento,
    selecionarDocumentoClinico,
    novoDocumentoClinicoLivre,
    documentoVariaveisNaoResolvidas,
    criarDocumentoClinicoDeTemplate,
    salvarDocumentoClinico,
    baixarPdfDocumentoClinico,
    excluirDocumentoClinico,
    restaurarDocumentoClinico,
    editarDocumentoTemplate,
    salvarDocumentoTemplate,
    toggleDocumentoTemplate,
  };
}
