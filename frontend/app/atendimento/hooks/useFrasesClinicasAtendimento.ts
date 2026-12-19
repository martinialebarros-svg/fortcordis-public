"use client";

import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import { extractApiErrorMessageSync } from "@/lib/api-error";
import { buildClinicalPhraseLibraryPath, mergeRecordsById } from "@/lib/atendimento-library-loading";
import { type ClinicalFieldKey, type ClinicalPhraseRecord } from "@/lib/atendimento-clinical-notes";
import type { ClinicalPhraseForm } from "../tipos";
import { emptyClinicalPhraseForm } from "../utilitarios";
import api from "@/lib/axios";

export interface UseFrasesClinicasAtendimentoParams {
  setErro: Dispatch<SetStateAction<string>>;
  setSucesso: Dispatch<SetStateAction<string>>;
}

// Biblioteca de frases clinicas do atendimento: estado, busca e acoes que
// antes ficavam em page.tsx. O corpo de cada acao e o mesmo de antes.
export function useFrasesClinicasAtendimento({
  setErro,
  setSucesso,
}: UseFrasesClinicasAtendimentoParams) {
  const [clinicalPhrases, setClinicalPhrases] = useState<ClinicalPhraseRecord[]>([]);
  const [totalClinicalPhrases, setTotalClinicalPhrases] = useState(0);
  const [buscaFrasesBiblioteca, setBuscaFrasesBiblioteca] = useState("");
  const [frasesBibliotecaCarregadas, setFrasesBibliotecaCarregadas] = useState(false);
  const [savingQuickPhrase, setSavingQuickPhrase] = useState(false);
  const [clinicalPhraseSearch, setClinicalPhraseSearch] = useState("");
  const [clinicalPhraseSectionFilter, setClinicalPhraseSectionFilter] = useState<ClinicalFieldKey | "">("");
  const [clinicalPhraseForm, setClinicalPhraseForm] = useState<ClinicalPhraseForm>(emptyClinicalPhraseForm());
  const [savingClinicalPhrase, setSavingClinicalPhrase] = useState(false);
  const [showPhraseBank, setShowPhraseBank] = useState(false);
  const frasesClinicasBuscaRequestIdRef = useRef(0);
  const fraseClinicaBuscaTimerRef = useRef<number | null>(null);
  const frasesClinicasCarregadasPorSecaoRef = useRef<Set<ClinicalFieldKey>>(new Set());

  const clinicalPhrasesFiltered = useMemo(() => {
    const search = clinicalPhraseSearch.trim().toLowerCase();
    return clinicalPhrases.filter((item) => {
      if (clinicalPhraseSectionFilter && item.secao !== clinicalPhraseSectionFilter) return false;
      if (!search) return true;
      return (
        item.secao.toLowerCase().includes(search) ||
        item.titulo.toLowerCase().includes(search) ||
        item.texto.toLowerCase().includes(search)
      );
    });
  }, [clinicalPhraseSearch, clinicalPhraseSectionFilter, clinicalPhrases]);

  const carregarFrasesClinicas = useCallback(async (options: { search?: string; skip?: number; append?: boolean } = {}) => {
    const requestId = ++frasesClinicasBuscaRequestIdRef.current;
    try {
      const response = await api.get(buildClinicalPhraseLibraryPath({ ...options, includeInactive: true }));
      const items = response.data?.frases || [];
      if (requestId !== frasesClinicasBuscaRequestIdRef.current) return [];
      setClinicalPhrases((prev) => (options.append ? mergeRecordsById(prev, items) : items));
      setTotalClinicalPhrases(Number(response.data?.total || items.length));
      setBuscaFrasesBiblioteca(options.search?.trim() || "");
      setFrasesBibliotecaCarregadas(true);
      frasesClinicasCarregadasPorSecaoRef.current.clear();
      return items;
    } catch (e: any) {
      if (requestId === frasesClinicasBuscaRequestIdRef.current) {
        setErro(extractApiErrorMessageSync(e, "Erro ao atualizar banco de frases clinicas."));
      }
      return [];
    }
  }, []);

  const carregarMaisFrasesClinicas = useCallback(
    () => carregarFrasesClinicas({ search: buscaFrasesBiblioteca, skip: clinicalPhrases.length, append: true }),
    [buscaFrasesBiblioteca, carregarFrasesClinicas, clinicalPhrases.length]
  );

  const agendarBuscaFrasesClinicas = useCallback(
    (termo: string) => {
      if (fraseClinicaBuscaTimerRef.current) {
        window.clearTimeout(fraseClinicaBuscaTimerRef.current);
      }
      fraseClinicaBuscaTimerRef.current = window.setTimeout(() => {
        void carregarFrasesClinicas({ search: termo.trim() });
      }, 250);
    },
    [carregarFrasesClinicas]
  );

  const atualizarBuscaFrasesClinicas = useCallback(
    (valor: string) => {
      setClinicalPhraseSearch(valor);
      agendarBuscaFrasesClinicas(valor);
    },
    [agendarBuscaFrasesClinicas]
  );

  const carregarFrasesClinicasPorSecoes = useCallback(async (secoes: ClinicalFieldKey[]) => {
    const secoesPendentes = secoes.filter((secao) => !frasesClinicasCarregadasPorSecaoRef.current.has(secao));
    if (secoesPendentes.length === 0) return;
    const resultados = await Promise.allSettled(
      secoesPendentes.map((secao) => api.get(buildClinicalPhraseLibraryPath({ secao })))
    );
    const frases = resultados.flatMap((resultado, index) => {
      if (resultado.status !== "fulfilled") return [];
      frasesClinicasCarregadasPorSecaoRef.current.add(secoesPendentes[index]);
      return resultado.value.data?.frases || [];
    });
    if (frases.length > 0) {
      setClinicalPhrases((prev) => mergeRecordsById(prev, frases));
    }
  }, []);

  const editarFraseClinica = (item: ClinicalPhraseRecord) => {
    setClinicalPhraseForm({
      id: item.id,
      secao: item.secao,
      titulo: item.titulo,
      texto: item.texto,
      ordem: String(item.ordem ?? ""),
      ativo: Number(item.ativo ?? 1),
    });
  };

  const resetClinicalPhraseForm = () => {
    setClinicalPhraseForm(emptyClinicalPhraseForm());
  };

  const saveClinicalPhrase = async () => {
    try {
      if (!clinicalPhraseForm.titulo.trim() || !clinicalPhraseForm.texto.trim()) {
        setErro("Preencha titulo e texto da frase clinica.");
        return;
      }

      setSavingClinicalPhrase(true);
      const payload = {
        secao: clinicalPhraseForm.secao,
        titulo: clinicalPhraseForm.titulo,
        texto: clinicalPhraseForm.texto,
        ordem: clinicalPhraseForm.ordem ? Number(clinicalPhraseForm.ordem) : 0,
        ativo: clinicalPhraseForm.ativo,
      };

      if (clinicalPhraseForm.id) {
        await api.put(`/atendimentos/frases-clinicas/${clinicalPhraseForm.id}`, payload);
        setSucesso("Frase clinica atualizada com sucesso.");
      } else {
        await api.post("/atendimentos/frases-clinicas", payload);
        setSucesso("Frase clinica criada com sucesso.");
      }

      await carregarFrasesClinicas();
      resetClinicalPhraseForm();
      setErro("");
    } catch (e: any) {
      setErro(extractApiErrorMessageSync(e, "Erro ao salvar frase clinica."));
    } finally {
      setSavingClinicalPhrase(false);
    }
  };

  const toggleClinicalPhrase = async (item: ClinicalPhraseRecord) => {
    try {
      if (Number(item.ativo ?? 1) === 1) {
        await api.delete(`/atendimentos/frases-clinicas/${item.id}`);
        setSucesso("Frase clinica desativada.");
      } else {
        await api.post(`/atendimentos/frases-clinicas/${item.id}/restaurar`);
        setSucesso("Frase clinica reativada.");
      }
      await carregarFrasesClinicas();
      setErro("");
    } catch (e: any) {
      setErro(extractApiErrorMessageSync(e, "Erro ao atualizar status da frase clinica."));
    }
  };

  const salvarFraseRapida = async (secao: ClinicalFieldKey, titulo: string, texto: string) => {
    const tituloLimpo = titulo.trim();
    const textoLimpo = texto.trim();
    if (!tituloLimpo || !textoLimpo) {
      setErro("Preencha titulo e texto da frase rapida.");
      return false;
    }
    try {
      setSavingQuickPhrase(true);
      await api.post("/atendimentos/frases-clinicas", {
        secao,
        titulo: tituloLimpo,
        texto: textoLimpo,
        ordem: 0,
        ativo: 1,
      });
      await carregarFrasesClinicas();
      setSucesso("Frase rapida salva. Ja disponivel como atalho nesta secao.");
      setErro("");
      return true;
    } catch (e: any) {
      setErro(extractApiErrorMessageSync(e, "Erro ao salvar frase rapida."));
      return false;
    } finally {
      setSavingQuickPhrase(false);
    }
  };

  return {
    clinicalPhrases,
    totalClinicalPhrases,
    frasesBibliotecaCarregadas,
    savingQuickPhrase,
    clinicalPhraseSearch,
    setClinicalPhraseSearch,
    clinicalPhraseSectionFilter,
    setClinicalPhraseSectionFilter,
    clinicalPhraseForm,
    setClinicalPhraseForm,
    savingClinicalPhrase,
    showPhraseBank,
    setShowPhraseBank,
    clinicalPhrasesFiltered,
    carregarFrasesClinicas,
    carregarMaisFrasesClinicas,
    atualizarBuscaFrasesClinicas,
    carregarFrasesClinicasPorSecoes,
    editarFraseClinica,
    resetClinicalPhraseForm,
    saveClinicalPhrase,
    toggleClinicalPhrase,
    salvarFraseRapida,
  };
}
