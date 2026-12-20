"use client";

import { useState, type Dispatch, type SetStateAction } from "react";
import { normalizePeso } from "@/lib/atendimento-utils";
import { suggestMedicationPresentation } from "@/lib/clinical-medication";
import type { AtendimentoForm, Medicamento, PrescricaoCampoObrigatorio, PrescricaoPreset, WorkspacePainel } from "../tipos";
import {
  calcularDosePrescricaoItem,
  emptyPrescriptionItem,
  formatarDoseTextoCalculada,
  gerarItemLocalId,
  hydratePrescriptionItem,
  isPrescriptionItemEmpty,
  normalizarTokenPrescricao,
} from "../utilitarios";

export interface UsePresetsPrescricaoAtendimentoParams {
  form: AtendimentoForm;
  setField: (name: keyof AtendimentoForm, value: any) => void;
  medicamentos: Medicamento[];
  setPrescricaoValidationErrors: Dispatch<
    SetStateAction<Record<number, Partial<Record<PrescricaoCampoObrigatorio, string>>>>
  >;
  setErro: Dispatch<SetStateAction<string>>;
  setSucesso: Dispatch<SetStateAction<string>>;
  setWorkspacePainel: Dispatch<SetStateAction<WorkspacePainel>>;
}

// Presets (modelos) de prescricao: estado e acoes que antes ficavam em
// page.tsx. O corpo de cada acao e o mesmo de antes. Carregar e gravar os
// presets no navegador continua nos efeitos da pagina, na mesma ordem.
export function usePresetsPrescricaoAtendimento({
  form,
  setField,
  medicamentos,
  setPrescricaoValidationErrors,
  setErro,
  setSucesso,
  setWorkspacePainel,
}: UsePresetsPrescricaoAtendimentoParams) {
  const [prescriptionPresets, setPrescriptionPresets] = useState<PrescricaoPreset[]>([]);
  const [nomeNovoPresetPrescricao, setNomeNovoPresetPrescricao] = useState("");
  const [presetPrescricaoEmEdicaoId, setPresetPrescricaoEmEdicaoId] = useState<string | null>(null);

  const salvarPresetPrescricaoAtual = () => {
    const nome = nomeNovoPresetPrescricao.trim();
    const itens = form.prescricao_itens
      .filter((item) => item.medicamento_id || (item.medicamento_nome || "").trim())
      .map((item) => ({
        ...hydratePrescriptionItem(item),
        id: undefined,
        _localId: undefined,
        historico_ajustes: [],
      }));

    if (!nome) {
      setErro("Informe um nome para o preset de prescricao.");
      return;
    }
    if (!itens.length) {
      setErro("Adicione pelo menos um item na prescricao antes de salvar o preset.");
      return;
    }

    const presetAnterior = presetPrescricaoEmEdicaoId
      ? prescriptionPresets.find((item) => item.id === presetPrescricaoEmEdicaoId)
      : null;
    const preset: PrescricaoPreset = {
      id: presetAnterior?.id || `prescription-preset-${Date.now()}`,
      nome,
      created_at: presetAnterior?.created_at || new Date().toISOString(),
      orientacoes_gerais: form.prescricao_orientacoes || "",
      retorno_dias: form.prescricao_retorno_dias || "",
      itens,
    };
    const nomeNormalizado = normalizarTokenPrescricao(nome);
    setPrescriptionPresets((prev) => [
      preset,
      ...prev.filter(
        (item) => item.id !== preset.id && normalizarTokenPrescricao(item.nome) !== nomeNormalizado
      ),
    ]);
    setPresetPrescricaoEmEdicaoId(null);
    setNomeNovoPresetPrescricao("");
    setSucesso(
      presetAnterior
        ? `Preset de prescricao "${nome}" atualizado.`
        : `Preset de prescricao "${nome}" salvo.`
    );
    setErro("");
  };

  const aplicarPresetPrescricao = (preset: PrescricaoPreset) => {
    const pesoReferencia = normalizePeso(form.triagem.peso);
    const itensGerados = preset.itens.map((item) => {
      const hydrated = hydratePrescriptionItem({ ...item, id: undefined, _localId: gerarItemLocalId(), historico_ajustes: [] });
      if (hydrated.posologia_texto != null) return hydrated;
      const med = hydrated.medicamento_id ? medicamentos.find((entry) => entry.id === hydrated.medicamento_id) || null : null;
      const nextItem = {
        ...hydrated,
        peso_referencia_kg: pesoReferencia ? String(pesoReferencia) : hydrated.peso_referencia_kg,
      };
      if (pesoReferencia) {
        const presentationSuggestion =
          med && !(nextItem.medicamento_nome || "").toLowerCase().includes("formula manipulada")
            ? suggestMedicationPresentation(pesoReferencia, med)
            : null;
        const calculo = calcularDosePrescricaoItem(nextItem, med, pesoReferencia);
        const doseCalculada = formatarDoseTextoCalculada(calculo);
        return {
          ...nextItem,
          apresentacao_selecionada:
            presentationSuggestion && !presentationSuggestion.requerManipulacao
              ? presentationSuggestion.presentationLabel
              : nextItem.apresentacao_selecionada,
          dose:
            presentationSuggestion && !presentationSuggestion.requerManipulacao && presentationSuggestion.doseAplicada
              ? presentationSuggestion.doseAplicada
              : (doseCalculada || nextItem.dose),
        };
      }
      return nextItem;
    });

    const itensAtuaisPreenchidos = form.prescricao_itens.filter((item) => !isPrescriptionItemEmpty(item));
    const itensFinais = itensAtuaisPreenchidos.length === 0 ? itensGerados : [...itensAtuaisPreenchidos, ...itensGerados];

    const orientacaoPreset = (preset.orientacoes_gerais || "").trim();
    const orientacoesAtuais = (form.prescricao_orientacoes || "").trim();
    const orientacoesFinais = orientacaoPreset
      ? orientacoesAtuais
        ? orientacoesAtuais.includes(orientacaoPreset)
          ? orientacoesAtuais
          : `${orientacoesAtuais}\n\n${orientacaoPreset}`
        : orientacaoPreset
      : orientacoesAtuais;

    setField("prescricao_itens", itensFinais.length ? itensFinais : [emptyPrescriptionItem()]);
    setField("prescricao_orientacoes", orientacoesFinais);
    if (!form.prescricao_retorno_dias && preset.retorno_dias) {
      setField("prescricao_retorno_dias", preset.retorno_dias);
    }
    setPrescricaoValidationErrors({});
    setSucesso(`Preset de prescricao "${preset.nome}" aplicado.`);
    setErro("");
  };

  const editarPresetPrescricao = (preset: PrescricaoPreset) => {
    const itens = preset.itens.length
      ? preset.itens.map((item) => hydratePrescriptionItem({ ...item, id: undefined, _localId: gerarItemLocalId(), historico_ajustes: [] }))
      : [emptyPrescriptionItem()];
    setField("prescricao_itens", itens);
    setField("prescricao_orientacoes", preset.orientacoes_gerais || "");
    setField("prescricao_retorno_dias", preset.retorno_dias || "");
    setPrescricaoValidationErrors({});
    setNomeNovoPresetPrescricao(preset.nome);
    setPresetPrescricaoEmEdicaoId(preset.id);
    setWorkspacePainel("prescricao");
    setSucesso(`Preset de prescricao "${preset.nome}" carregado para edicao.`);
    setErro("");
  };

  const cancelarEdicaoPresetPrescricao = () => {
    setPresetPrescricaoEmEdicaoId(null);
    setNomeNovoPresetPrescricao("");
  };

  const removerPresetPrescricao = (presetId: string) => {
    setPrescriptionPresets((prev) => prev.filter((item) => item.id !== presetId));
    if (presetPrescricaoEmEdicaoId === presetId) {
      setPresetPrescricaoEmEdicaoId(null);
      setNomeNovoPresetPrescricao("");
    }
  };

  return {
    prescriptionPresets,
    setPrescriptionPresets,
    nomeNovoPresetPrescricao,
    setNomeNovoPresetPrescricao,
    presetPrescricaoEmEdicaoId,
    salvarPresetPrescricaoAtual,
    aplicarPresetPrescricao,
    editarPresetPrescricao,
    cancelarEdicaoPresetPrescricao,
    removerPresetPrescricao,
  };
}
