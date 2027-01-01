"use client";

import { useRef, useState, type Dispatch, type MutableRefObject, type SetStateAction } from "react";
import api from "@/lib/axios";
import { extractApiErrorMessageSync } from "@/lib/api-error";
import type { AtendimentoForm, PrescricaoCampoObrigatorio, PrescricaoOrigem, ReceitaResumo, WorkspacePainel } from "../tipos";
import {
  emptyPrescriptionItem,
  hydratePrescriptionItem,
  isPrescriptionItemEmpty,
  serializeAtendimentoSnapshot,
} from "../utilitarios";

export interface UseReceitasAtendimentoParams {
  setErro: Dispatch<SetStateAction<string>>;
  setSucesso: Dispatch<SetStateAction<string>>;
  setWorkspacePainel: Dispatch<SetStateAction<WorkspacePainel>>;
  setPrescricaoOrigem: Dispatch<SetStateAction<PrescricaoOrigem | null>>;
  setForm: Dispatch<SetStateAction<AtendimentoForm>>;
  setPrescricaoValidationErrors: Dispatch<SetStateAction<Record<number, Partial<Record<PrescricaoCampoObrigatorio, string>>>>>;
  formRef: MutableRefObject<AtendimentoForm>;
  lastPersistedSnapshotRef: MutableRefObject<string>;
  hydratingFormRef: MutableRefObject<boolean>;
  selecionadoRef: MutableRefObject<number | null>;
  abrirAtendimentoRequestIdRef: MutableRefObject<number>;
  salvamentoAtendimentoEmVooRef: MutableRefObject<Promise<number | null> | null>;
  pdfDownloadInFlightRef: MutableRefObject<"exames" | "prescricao" | "controle_especial" | null>;
  setPrescricaoEditorManualAberto: Dispatch<SetStateAction<boolean>>;
  focoItemManualRef: MutableRefObject<string | null>;
  setMedicamentoBuscaPorItem: Dispatch<SetStateAction<Record<number, string>>>;
  setMedicamentoFocoPorItem: Dispatch<SetStateAction<Record<number, boolean>>>;
  gravarBackupLocalAtendimento: (formAtual: AtendimentoForm) => void;
  adicionarItemPrescricaoEmBranco: (options?: { manipulado?: boolean }) => void;
  saveAtendimento: (mode?: "manual" | "autosave") => Promise<number | null>;
}

// Receitas do atendimento (receita principal e complementares): estado e
// acoes de selecionar, criar e trocar de receita, que antes ficavam em
// page.tsx. O corpo de cada acao e o mesmo de antes.
export function useReceitasAtendimento({
  setErro,
  setSucesso,
  setWorkspacePainel,
  setPrescricaoOrigem,
  setForm,
  setPrescricaoValidationErrors,
  formRef,
  lastPersistedSnapshotRef,
  hydratingFormRef,
  selecionadoRef,
  abrirAtendimentoRequestIdRef,
  salvamentoAtendimentoEmVooRef,
  pdfDownloadInFlightRef,
  setPrescricaoEditorManualAberto,
  focoItemManualRef,
  setMedicamentoBuscaPorItem,
  setMedicamentoFocoPorItem,
  gravarBackupLocalAtendimento,
  adicionarItemPrescricaoEmBranco,
  saveAtendimento,
}: UseReceitasAtendimentoParams) {
  const [receitas, setReceitas] = useState<ReceitaResumo[]>([]);
  const [criandoReceita, setCriandoReceita] = useState(false);
  const [selecionandoReceita, setSelecionandoReceita] = useState(false);
  const trocaReceitaEmVooRef = useRef(false);

  const aplicarReceitaNoFormulario = (receita: ReceitaResumo | null) => {
    const proximo: AtendimentoForm = {
      ...formRef.current,
      prescricao_alvo_id: receita && receita.sequencia > 1 ? receita.id : null,
      prescricao_orientacoes: receita?.orientacoes_gerais || "",
      prescricao_retorno_dias: receita?.retorno_dias ? String(receita.retorno_dias) : "",
      prescricao_itens: receita?.itens?.length
        ? receita.itens.map(hydratePrescriptionItem)
        : [emptyPrescriptionItem()],
    };
    hydratingFormRef.current = true;
    formRef.current = proximo;
    setForm(proximo);
    // Trocar de receita nao e edicao: sem realinhar o snapshot, o autosave
    // dispararia um save so por causa da troca.
    lastPersistedSnapshotRef.current = serializeAtendimentoSnapshot(proximo);
    gravarBackupLocalAtendimento(proximo);
    setPrescricaoValidationErrors({});
    setMedicamentoBuscaPorItem({});
    setMedicamentoFocoPorItem({});
    setPrescricaoEditorManualAberto(false);
    focoItemManualRef.current = null;
    setPrescricaoOrigem(null);
    if (typeof window !== "undefined") {
      window.requestAnimationFrame(() => {
        hydratingFormRef.current = false;
      });
    }
  };

  const podeTrocarReceita = () => {
    if (formRef.current.prescricao_itens.some((item) =>
      !item.medicamento_id && !item.medicamento_nome.trim() && !isPrescriptionItemEmpty(item)
    )) {
      setWorkspacePainel("prescricao");
      setErro("Informe o nome dos medicamentos preenchidos antes de trocar de receita.");
      return false;
    }
    return true;
  };

  const salvarAntesDeTrocarReceita = async (): Promise<number | null> => {
    const atendimentoId = await saveAtendimento("autosave");
    // A reconciliação do salvamento preenche os IDs dos itens após o render.
    await new Promise<void>((resolve) => { window.requestAnimationFrame(() => resolve()); });
    return atendimentoId;
  };

  const editorDeReceitaSincronizado = () =>
    serializeAtendimentoSnapshot(formRef.current) === lastPersistedSnapshotRef.current;

  const selecionarReceita = async (prescricaoId: number | null) => {
    const alvoAtual = formRef.current.prescricao_alvo_id;
    const alvo = prescricaoId
      ? receitas.find((item) => item.id === prescricaoId)
      : receitas.find((item) => item.sequencia === 1);
    if (!alvo || alvoAtual === prescricaoId || trocaReceitaEmVooRef.current || pdfDownloadInFlightRef.current) return;
    if (!podeTrocarReceita()) return;

    trocaReceitaEmVooRef.current = true;
    setSelecionandoReceita(true);
    try {
      if (salvamentoAtendimentoEmVooRef.current || !editorDeReceitaSincronizado()) {
        const abertura = abrirAtendimentoRequestIdRef.current;
        const atendimentoId = await salvarAntesDeTrocarReceita();
        if (!atendimentoId || selecionadoRef.current !== atendimentoId ||
            abertura !== abrirAtendimentoRequestIdRef.current || !podeTrocarReceita()) return;
        if (!editorDeReceitaSincronizado()) {
          setErro("Há alterações recentes. Aguarde o salvamento e selecione a receita novamente.");
          return;
        }
      }
      aplicarReceitaNoFormulario(alvo);
      setErro("");
    } finally {
      trocaReceitaEmVooRef.current = false;
      setSelecionandoReceita(false);
    }
  };

  const criarReceitaComplementar = async (adendoId?: number | null) => {
    if (!formRef.current.paciente_id || trocaReceitaEmVooRef.current || pdfDownloadInFlightRef.current) return;
    if (!podeTrocarReceita()) return;

    const iniciarPrimeira = !adendoId && !receitas.length &&
      formRef.current.prescricao_itens.every(isPrescriptionItemEmpty) &&
      !formRef.current.prescricao_orientacoes.trim() && !formRef.current.prescricao_retorno_dias;
    const abertura = abrirAtendimentoRequestIdRef.current;
    const pacienteId = formRef.current.paciente_id;
    const alvoAtual = formRef.current.prescricao_alvo_id;
    const contextoAtual = () =>
      abertura === abrirAtendimentoRequestIdRef.current && pacienteId === formRef.current.paciente_id;

    trocaReceitaEmVooRef.current = true;
    setCriandoReceita(true);
    try {
      const atendimentoId = await salvarAntesDeTrocarReceita();
      if (!atendimentoId || !contextoAtual() || selecionadoRef.current !== atendimentoId || !podeTrocarReceita()) return;
      if (!editorDeReceitaSincronizado()) {
        setErro("Há alterações recentes. Aguarde o salvamento e tente criar a receita novamente.");
        return;
      }

      if (iniciarPrimeira) {
        adicionarItemPrescricaoEmBranco();
        setSucesso("Receita do dia criada.");
        return;
      }

      const origemId = adendoId
        ? alvoAtual || receitas.find((item) => item.sequencia === 1)?.id || null
        : null;
      const response = await api.post(`/atendimentos/${atendimentoId}/prescricoes`, {
        adendo_id: adendoId || null,
        copiar_de_prescricao_id: origemId,
      });
      if (!contextoAtual() || selecionadoRef.current !== atendimentoId) return;
      const nova: ReceitaResumo = response.data.prescricao;

      setReceitas((prev) => [...prev.filter((item) => item.id !== nova.id), nova]);
      if (!editorDeReceitaSincronizado() || !podeTrocarReceita()) {
        setSucesso(`Receita ${nova.sequencia} criada. Abra-a pelo seletor quando terminar a edição atual.`);
        return;
      }
      aplicarReceitaNoFormulario(nova);
      setErro("");
      setWorkspacePainel("prescricao");
      setSucesso(origemId ? `Receita ${nova.sequencia} criada a partir da anterior.` : `Receita ${nova.sequencia} criada.`);
    } catch (e: any) {
      if (contextoAtual()) setErro(extractApiErrorMessageSync(e, "Não foi possível criar a receita."));
    } finally {
      trocaReceitaEmVooRef.current = false;
      setCriandoReceita(false);
    }
  };

  return {
    receitas,
    setReceitas,
    criandoReceita,
    selecionandoReceita,
    trocaReceitaEmVooRef,
    editorDeReceitaSincronizado,
    selecionarReceita,
    criarReceitaComplementar,
  };
}
