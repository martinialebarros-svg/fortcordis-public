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
import { buildMedicationLibraryPath, mergeRecordsById } from "@/lib/atendimento-library-loading";
import { parseStringListInput } from "@/lib/atendimento-utils";
import type { Medicamento, MedicamentoForm, WorkspacePainel } from "../tipos";
import { emptyMedicationForm, hydrateMedicationForm } from "../utilitarios";
import api from "@/lib/axios";

export interface UseBibliotecaMedicamentosAtendimentoParams {
  FuseLib: null | typeof import("fuse.js").default;
  setErro: Dispatch<SetStateAction<string>>;
  setSucesso: Dispatch<SetStateAction<string>>;
  setWorkspacePainel: Dispatch<SetStateAction<WorkspacePainel>>;
}

// Biblioteca de medicamentos do atendimento: lista, busca e cadastro, que
// antes ficavam em page.tsx. O corpo de cada acao e o mesmo de antes. Os itens
// da receita (aplicar medicamento, busca por item) continuam na pagina.
export function useBibliotecaMedicamentosAtendimento({
  FuseLib,
  setErro,
  setSucesso,
  setWorkspacePainel,
}: UseBibliotecaMedicamentosAtendimentoParams) {
  const [medicamentos, setMedicamentos] = useState<Medicamento[]>([]);
  const [totalMedicamentos, setTotalMedicamentos] = useState(0);
  const [buscaMedicamentosBiblioteca, setBuscaMedicamentosBiblioteca] = useState("");
  const [medicamentosBibliotecaCarregados, setMedicamentosBibliotecaCarregados] = useState(false);
  const [showMedicationBank, setShowMedicationBank] = useState(false);
  const medicamentosBuscaRequestIdRef = useRef(0);
  const medicamentoBuscaTimerRef = useRef<number | null>(null);
  const [medBusca, setMedBusca] = useState("");
  const [medForm, setMedForm] = useState<MedicamentoForm>(emptyMedicationForm());

  const medicamentosFuse = useMemo(
    () =>
      FuseLib
        ? new FuseLib(medicamentos, {
            keys: ["nome", "principio_ativo", "categoria", "classe_terapeutica"],
            threshold: 0.3,
            ignoreLocation: true,
          })
        : null,
    [FuseLib, medicamentos]
  );

  const carregarMedicamentosBanco = useCallback(async (options: { search?: string; skip?: number; append?: boolean } = {}) => {
    const requestId = ++medicamentosBuscaRequestIdRef.current;
    try {
      const response = await api.get(buildMedicationLibraryPath(options));
      const items = response.data?.items || [];
      if (requestId !== medicamentosBuscaRequestIdRef.current) return [];
      setMedicamentos((prev) => (options.append ? mergeRecordsById(prev, items) : items));
      setTotalMedicamentos(Number(response.data?.total || items.length));
      setBuscaMedicamentosBiblioteca(options.search?.trim() || "");
      setMedicamentosBibliotecaCarregados(true);
      return items;
    } catch (e: any) {
      if (requestId === medicamentosBuscaRequestIdRef.current) {
        setErro(extractApiErrorMessageSync(e, "Erro ao atualizar banco de medicamentos."));
      }
      return [];
    }
  }, []);

  const agendarBuscaMedicamentos = useCallback(
    (termo: string) => {
      if (medicamentoBuscaTimerRef.current) {
        window.clearTimeout(medicamentoBuscaTimerRef.current);
      }
      const buscaNormalizada = termo.trim();
      if (buscaNormalizada.length < 2) return;
      medicamentoBuscaTimerRef.current = window.setTimeout(() => {
        void carregarMedicamentosBanco({ search: buscaNormalizada });
      }, 250);
    },
    [carregarMedicamentosBanco]
  );

  const carregarMaisMedicamentosBanco = useCallback(
    () => carregarMedicamentosBanco({ search: buscaMedicamentosBiblioteca, skip: medicamentos.length, append: true }),
    [buscaMedicamentosBiblioteca, carregarMedicamentosBanco, medicamentos.length]
  );

  const resetMedicationForm = () => {
    setMedForm(emptyMedicationForm());
  };

  const editarMedicamento = (item: Medicamento) => {
    setShowMedicationBank(true);
    setMedForm(hydrateMedicationForm(item));
    setSucesso("");
    setErro("");
  };

  const duplicarMedicamentoManipulado = (item: Medicamento) => {
    const baseName = (item.nome || "").replace(/\s+-\s*formula manipulada$/i, "").trim() || item.nome;
    const observacoes = [
      `Formula manipulada derivada de ${baseName}.`,
      item.observacoes || "",
    ]
      .filter(Boolean)
      .join("\n\n");
    setShowMedicationBank(true);
    setMedForm({
      ...hydrateMedicationForm(item),
      id: null,
      nome: `${baseName} - formula manipulada`,
      parametrizacao_origem: "manual",
      duracao_padrao: "",
      observacoes,
    });
    setWorkspacePainel("bibliotecas");
    setSucesso("Formula pronta para revisao em Bibliotecas clinicas.");
    setErro("");
  };

  const desativarMedicamento = async (item: Medicamento) => {
    try {
      await api.delete(`/atendimentos/medicamentos/banco/${item.id}`);
      await carregarMedicamentosBanco();
      if (medForm.id === item.id) {
        resetMedicationForm();
      }
      setSucesso("Medicamento desativado com sucesso.");
      setErro("");
    } catch (e: any) {
      setErro(extractApiErrorMessageSync(e, "Erro ao desativar medicamento."));
    }
  };

  const saveMedicamento = async () => {
    try {
      if (!medForm.nome.trim()) {
        setErro("Informe o nome do medicamento.");
        return;
      }

      const payload = {
        ...medForm,
        id: undefined,
        dose_min_mg_kg: medForm.dose_min_mg_kg ? Number(medForm.dose_min_mg_kg) : null,
        dose_max_mg_kg: medForm.dose_max_mg_kg ? Number(medForm.dose_max_mg_kg) : null,
        dose_intervalo_horas: medForm.dose_intervalo_horas ? Number(medForm.dose_intervalo_horas) : null,
        concentracao_mg_ml: medForm.concentracao_mg_ml ? Number(medForm.concentracao_mg_ml) : null,
        concentracao_mg_comprimido: medForm.concentracao_mg_comprimido ? Number(medForm.concentracao_mg_comprimido) : null,
        interacoes: parseStringListInput(medForm.interacoes),
        ativo: medForm.ativo ?? 1,
      };

      if (medForm.id) {
        await api.put(`/atendimentos/medicamentos/banco/${medForm.id}`, payload);
        setSucesso("Medicamento atualizado com sucesso.");
      } else {
        await api.post("/atendimentos/medicamentos/banco", payload);
        setSucesso("Medicamento salvo com sucesso.");
      }

      await carregarMedicamentosBanco();
      resetMedicationForm();
      setErro("");
    } catch (e: any) {
      setErro(extractApiErrorMessageSync(e, "Erro ao salvar medicamento."));
    }
  };

  const atualizarBuscaMedicamentosBiblioteca = useCallback(
    (valor: string) => {
      setMedBusca(valor);
      agendarBuscaMedicamentos(valor);
    },
    [agendarBuscaMedicamentos]
  );

  return {
    medicamentos,
    totalMedicamentos,
    medicamentosBibliotecaCarregados,
    showMedicationBank,
    setShowMedicationBank,
    medBusca,
    setMedBusca,
    medForm,
    setMedForm,
    medicamentosFuse,
    carregarMedicamentosBanco,
    agendarBuscaMedicamentos,
    carregarMaisMedicamentosBanco,
    resetMedicationForm,
    editarMedicamento,
    duplicarMedicamentoManipulado,
    desativarMedicamento,
    saveMedicamento,
    atualizarBuscaMedicamentosBiblioteca,
  };
}
