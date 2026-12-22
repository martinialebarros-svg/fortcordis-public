"use client";

import type { Dispatch, MutableRefObject, SetStateAction } from "react";
import { suggestMedicationPresentation } from "@/lib/clinical-medication";
import { normalizePeso } from "@/lib/atendimento-utils";
import type { AtendimentoForm, Medicamento, PrescricaoCalculo, PrescricaoItem, WorkspacePainel } from "../tipos";
import {
  calcularDosePrescricaoItem,
  emptyPrescriptionItem,
  formatarDoseTextoCalculada,
  gerarItemLocalId,
  hydratePrescriptionItem,
  isPrescriptionItemEmpty,
  reindexarAposInsercaoDeItem,
  reindexarAposRemocaoDeItem,
  trocarIndicesAposMover,
} from "../utilitarios";

export interface UseItensPrescricaoAtendimentoParams {
  form: AtendimentoForm;
  setField: (name: keyof AtendimentoForm, value: any) => void;
  formRef: MutableRefObject<AtendimentoForm>;
  medicamentos: Medicamento[];
  setWorkspacePainel: Dispatch<SetStateAction<WorkspacePainel>>;
  focoItemManualRef: MutableRefObject<string | null>;
  setPrescricaoEditorManualAberto: Dispatch<SetStateAction<boolean>>;
  setPrescricaoBuscaRapida: Dispatch<SetStateAction<string>>;
  setMedicamentoBuscaPorItem: Dispatch<SetStateAction<Record<number, string>>>;
  setMedicamentoFocoPorItem: Dispatch<SetStateAction<Record<number, boolean>>>;
}

// Itens da receita: as acoes que adicionam, atualizam, removem, movem e
// duplicam itens da prescricao, que antes ficavam em page.tsx. O corpo de
// cada acao e o mesmo de antes. O estado continua na pagina.
export function useItensPrescricaoAtendimento({
  form,
  setField,
  formRef,
  medicamentos,
  setWorkspacePainel,
  focoItemManualRef,
  setPrescricaoEditorManualAberto,
  setPrescricaoBuscaRapida,
  setMedicamentoBuscaPorItem,
  setMedicamentoFocoPorItem,
}: UseItensPrescricaoAtendimentoParams) {
  const updatePrescricaoItem = (index: number, updates: Partial<PrescricaoItem>) => {
    setField(
      "prescricao_itens",
      form.prescricao_itens.map((item, itemIndex) => (itemIndex === index ? { ...item, ...updates } : item))
    );
  };

  const aplicarCalculoNaDose = (index: number, calculo: PrescricaoCalculo) => {
    const doseTexto = formatarDoseTextoCalculada(calculo);
    if (!doseTexto) return;
    updatePrescricaoItem(index, { dose: doseTexto });
  };

  const stripFormulaManipulada = (nome?: string | null) =>
    (nome || "").replace(/\s+-\s*formula manipulada$/i, "").trim();

  const aplicarSugestaoApresentacaoNaPrescricao = (
    idx: number,
    suggestion: ReturnType<typeof suggestMedicationPresentation>
  ) => {
    if (!suggestion) return;
    const itemAtual = form.prescricao_itens[idx];
    const medicamentoSelecionado = medicamentos.find((med) => med.id === itemAtual?.medicamento_id) || null;
    const nomeBase =
      stripFormulaManipulada(itemAtual?.medicamento_nome)
      || medicamentoSelecionado?.nome
      || itemAtual?.medicamento_nome
      || "";

    if (suggestion.requerManipulacao) {
      updatePrescricaoItem(idx, {
        medicamento_nome: nomeBase ? `${nomeBase} - formula manipulada` : itemAtual.medicamento_nome,
        apresentacao_selecionada: "",
      });
      return;
    }

    updatePrescricaoItem(idx, {
      medicamento_nome: nomeBase || itemAtual.medicamento_nome,
      apresentacao_selecionada: suggestion.presentationLabel,
      dose: suggestion.doseAplicada || itemAtual.dose,
    });
  };

  const criarItemPrescricaoDoMedicamento = (
    med: Medicamento,
    options?: { nomePersonalizado?: string; manipulado?: boolean }
  ): PrescricaoItem => {
    const pesoReferencia = normalizePeso(form.triagem.peso);
    const presentationSuggestion =
      options?.manipulado || !pesoReferencia
        ? null
        : suggestMedicationPresentation(pesoReferencia, med);
    const suggestedPresentation =
      presentationSuggestion && !presentationSuggestion.requerManipulacao
        ? presentationSuggestion.presentationLabel
        : "";
    const unidade = med.concentracao_mg_ml
      ? "ml"
      : med.concentracao_mg_comprimido
        ? "comprimido"
        : "mg";
    const itemBase: PrescricaoItem = {
      ...emptyPrescriptionItem(),
      medicamento_id: med.id,
      medicamento_nome: options?.nomePersonalizado || med.nome,
      apresentacao_selecionada: suggestedPresentation,
      frequencia: med.dose_intervalo_horas ? `a cada ${med.dose_intervalo_horas}h` : "",
      duracao: med.duracao_padrao || "",
      via: med.via_padrao || "Oral",
      dose_mg_kg:
        med.dose_max_mg_kg != null
          ? String(med.dose_max_mg_kg)
          : med.dose_min_mg_kg != null
            ? String(med.dose_min_mg_kg)
            : "",
      peso_referencia_kg: pesoReferencia ? String(pesoReferencia) : "",
      unidade_dose_calculo: unidade,
      concentracao_personalizada:
        unidade === "ml"
          ? (med.concentracao_mg_ml != null ? String(med.concentracao_mg_ml) : "")
          : unidade === "comprimido"
            ? (med.concentracao_mg_comprimido != null ? String(med.concentracao_mg_comprimido) : "")
            : "",
    };
    const calculo = calcularDosePrescricaoItem(itemBase, med, pesoReferencia);
    const doseCalculada = formatarDoseTextoCalculada(calculo);
    return {
      ...itemBase,
      dose:
        presentationSuggestion && !presentationSuggestion.requerManipulacao && presentationSuggestion.doseAplicada
          ? presentationSuggestion.doseAplicada
          : (doseCalculada || itemBase.dose),
    };
  };

  const adicionarMedicamentoNaPrescricao = (
    med: Medicamento,
    options?: { manipulado?: boolean }
  ) => {
    const nomeBase = stripFormulaManipulada(med.nome) || med.nome;
    const novoItem = criarItemPrescricaoDoMedicamento(med, {
      nomePersonalizado: options?.manipulado ? `${nomeBase} - formula manipulada` : med.nome,
      manipulado: options?.manipulado,
    });
    const primeiroItemVazio =
      form.prescricao_itens.length === 1 &&
      isPrescriptionItemEmpty(form.prescricao_itens[0]);
    setField(
      "prescricao_itens",
      primeiroItemVazio ? [novoItem] : [...form.prescricao_itens, novoItem]
    );
    setWorkspacePainel("prescricao");
  };

  const adicionarItemPrescricaoEmBranco = (options?: { manipulado?: boolean }) => {
    const itemVazio = {
      ...emptyPrescriptionItem(),
      medicamento_nome: options?.manipulado ? "Formula manipulada" : "",
    };
    const itensAtuais = formRef.current.prescricao_itens;
    const reutilizarItemInicial = itensAtuais.length === 1 && isPrescriptionItemEmpty(itensAtuais[0]);
    focoItemManualRef.current = itemVazio._localId ?? null;
    setField("prescricao_itens", reutilizarItemInicial ? [itemVazio] : [...itensAtuais, itemVazio]);
    setPrescricaoEditorManualAberto(true);
    setWorkspacePainel("prescricao");
  };

  const selecionarMedicamentoBuscaRapida = (med: Medicamento, manipulado = false) => {
    adicionarMedicamentoNaPrescricao(med, manipulado ? { manipulado: true } : undefined);
    setPrescricaoBuscaRapida("");
  };

  const toggleFormulaManipuladaPrescricao = (idx: number) => {
    const item = form.prescricao_itens[idx];
    const nomeAtual = (item?.medicamento_nome || "").trim();
    const medicamentoSelecionado = medicamentos.find((med) => med.id === item?.medicamento_id) || null;
    const nomeBase =
      stripFormulaManipulada(nomeAtual)
      || medicamentoSelecionado?.nome
      || nomeAtual;
    const formulaAtiva = /formula manipulada/i.test(nomeAtual);
    updatePrescricaoItem(idx, {
      medicamento_nome: formulaAtiva ? nomeBase : `${nomeBase} - formula manipulada`,
      apresentacao_selecionada: formulaAtiva ? item.apresentacao_selecionada : "",
    });
  };

  const aplicarMedicamentoNaPrescricao = (idx: number, medId: number | null) => {
    const med = medicamentos.find((item) => item.id === medId) || null;
    const pesoReferencia = normalizePeso(form.triagem.peso);
    const presentationSuggestion =
      med && pesoReferencia && !(form.prescricao_itens[idx]?.medicamento_nome || "").toLowerCase().includes("formula manipulada")
        ? suggestMedicationPresentation(pesoReferencia, med)
        : null;
    const suggestedPresentation =
      presentationSuggestion && !presentationSuggestion.requerManipulacao
        ? presentationSuggestion.presentationLabel
        : "";
    setField(
      "prescricao_itens",
      form.prescricao_itens.map((item, itemIndex) =>
        itemIndex === idx
          ? {
              ...item,
              dose:
                item.medicamento_id !== medId
                  ? (presentationSuggestion && !presentationSuggestion.requerManipulacao && presentationSuggestion.doseAplicada
                    ? presentationSuggestion.doseAplicada
                    : item.dose)
                  : item.dose,
              medicamento_id: medId,
              medicamento_nome:
                med
                  ? (item.medicamento_nome || "").toLowerCase().includes("formula manipulada")
                    ? `${med.nome} - formula manipulada`
                    : med.nome
                  : item.medicamento_nome,
              apresentacao_selecionada:
                (item.medicamento_nome || "").toLowerCase().includes("formula manipulada")
                  ? ""
                  : suggestedPresentation,
              frequencia:
                !item.frequencia && med?.dose_intervalo_horas
                  ? `a cada ${med.dose_intervalo_horas}h`
                  : item.frequencia,
              duracao: !item.duracao && med?.duracao_padrao ? med.duracao_padrao : item.duracao,
              via: (!item.via || item.via === "Oral") && med?.via_padrao ? med.via_padrao : item.via,
              dose_mg_kg:
                item.dose_mg_kg ||
                (med?.dose_max_mg_kg != null ? String(med.dose_max_mg_kg) : med?.dose_min_mg_kg != null ? String(med.dose_min_mg_kg) : ""),
              peso_referencia_kg: item.peso_referencia_kg || (form.triagem.peso ? String(form.triagem.peso) : ""),
              unidade_dose_calculo: med?.concentracao_mg_ml
                ? "ml"
                : med?.concentracao_mg_comprimido
                  ? "comprimido"
                  : "mg",
              concentracao_personalizada: med?.concentracao_mg_ml
                ? String(med.concentracao_mg_ml)
                : med?.concentracao_mg_comprimido
                  ? String(med.concentracao_mg_comprimido)
                  : item.concentracao_personalizada || "",
            }
          : item
      )
    );
  };

  const removerItemPrescricao = (idx: number) => {
    if (form.prescricao_itens.length === 1) {
      // Limpa o unico item em vez de remover
      setPrescricaoEditorManualAberto(false);
      setField("prescricao_itens", [emptyPrescriptionItem()]);
      setMedicamentoBuscaPorItem({});
      setMedicamentoFocoPorItem({});
    } else {
      setField(
        "prescricao_itens",
        form.prescricao_itens.filter((_, itemIndex) => itemIndex !== idx)
      );
      setMedicamentoBuscaPorItem((prev) => reindexarAposRemocaoDeItem(prev, idx));
      setMedicamentoFocoPorItem((prev) => reindexarAposRemocaoDeItem(prev, idx));
    }
  };
  const moverItemPrescricao = (idx: number, direcao: -1 | 1) => {
    const destino = idx + direcao;
    if (destino < 0 || destino >= form.prescricao_itens.length) return;
    const itens = [...form.prescricao_itens];
    [itens[idx], itens[destino]] = [itens[destino], itens[idx]];
    setField("prescricao_itens", itens);
    setMedicamentoBuscaPorItem((prev) => trocarIndicesAposMover(prev, idx, destino));
    setMedicamentoFocoPorItem((prev) => trocarIndicesAposMover(prev, idx, destino));
  };
  const duplicarItemPrescricao = (idx: number) => {
    const copia: PrescricaoItem = {
      ...hydratePrescriptionItem(form.prescricao_itens[idx]),
      id: undefined,
      _localId: gerarItemLocalId(),
      historico_ajustes: [],
    };
    const itens = [...form.prescricao_itens];
    itens.splice(idx + 1, 0, copia);
    setField("prescricao_itens", itens);
    setMedicamentoBuscaPorItem((prev) => reindexarAposInsercaoDeItem(prev, idx + 1));
    setMedicamentoFocoPorItem((prev) => reindexarAposInsercaoDeItem(prev, idx + 1));
  };

  return {
    updatePrescricaoItem,
    aplicarCalculoNaDose,
    aplicarSugestaoApresentacaoNaPrescricao,
    adicionarMedicamentoNaPrescricao,
    adicionarItemPrescricaoEmBranco,
    selecionarMedicamentoBuscaRapida,
    toggleFormulaManipuladaPrescricao,
    aplicarMedicamentoNaPrescricao,
    removerItemPrescricao,
    moverItemPrescricao,
    duplicarItemPrescricao,
  };
}
