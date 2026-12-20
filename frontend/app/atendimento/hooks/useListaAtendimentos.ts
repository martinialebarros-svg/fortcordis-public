"use client";

import { useMemo, useState, type Dispatch, type SetStateAction } from "react";
import api from "@/lib/axios";
import { extractApiErrorMessageSync } from "@/lib/api-error";
import { ATENDIMENTOS_LIST_LIMIT } from "@/lib/atendimento-cadastro";
import type { AtendimentoResumo } from "../tipos";

export interface UseListaAtendimentosParams {
  setErro: Dispatch<SetStateAction<string>>;
}

// Lista lateral de atendimentos (busca, filtros e paginacao): estado e acoes
// que antes ficavam em page.tsx. O corpo de cada acao e o mesmo de antes.
export function useListaAtendimentos({ setErro }: UseListaAtendimentosParams) {
  const [lista, setLista] = useState<AtendimentoResumo[]>([]);
  const [clinicaFiltroAplicado, setClinicaFiltroAplicado] = useState("");
  const [busca, setBusca] = useState("");
  const [statusFiltro, setStatusFiltro] = useState("");
  const [clinicaFiltro, setClinicaFiltro] = useState("");
  const [dataInicioFiltro, setDataInicioFiltro] = useState("");
  const [dataFimFiltro, setDataFimFiltro] = useState("");
  const [documentacaoIncompletaFiltro, setDocumentacaoIncompletaFiltro] = useState(false);
  const [paginaLista, setPaginaLista] = useState(1);
  const [totalLista, setTotalLista] = useState(0);

  const carregarLista = async (
    page: number = paginaLista,
    filtrosOverride?: {
      busca?: string;
      status?: string;
      clinicaId?: string;
      dataInicio?: string;
      dataFim?: string;
      documentacaoIncompleta?: boolean;
    }
  ) => {
    try {
      const params = new URLSearchParams();
      const safePage = Number.isFinite(page) && page > 0 ? page : 1;
      const buscaAtual = filtrosOverride?.busca ?? busca;
      const statusAtual = filtrosOverride?.status ?? statusFiltro;
      const clinicaAtual = filtrosOverride?.clinicaId ?? clinicaFiltro;
      const dataInicioAtual = filtrosOverride?.dataInicio ?? dataInicioFiltro;
      const dataFimAtual = filtrosOverride?.dataFim ?? dataFimFiltro;
      const documentacaoIncompletaAtual =
        filtrosOverride?.documentacaoIncompleta ?? documentacaoIncompletaFiltro;
      params.append("limit", String(ATENDIMENTOS_LIST_LIMIT));
      params.append("skip", String((safePage - 1) * ATENDIMENTOS_LIST_LIMIT));
      if (statusAtual) params.append("status", statusAtual);
      if (buscaAtual.trim()) params.append("search", buscaAtual.trim());
      if (clinicaAtual) params.append("clinica_id", clinicaAtual);
      if (dataInicioAtual) params.append("data_inicio", `${dataInicioAtual}T00:00:00`);
      if (dataFimAtual) params.append("data_fim", `${dataFimAtual}T23:59:59`);
      if (documentacaoIncompletaAtual) params.append("documentacao_incompleta", "true");
      const response = await api.get(`/atendimentos?${params.toString()}`);
      setLista(response.data?.items || []);
      setTotalLista(Number(response.data?.total || 0));
      setPaginaLista(safePage);
      setClinicaFiltroAplicado(clinicaAtual);
    } catch (e: any) {
      setErro(extractApiErrorMessageSync(e, "Erro ao listar atendimentos."));
    }
  };

  const filtered = useMemo(() => lista, [lista]);
  const totalPaginasLista = Math.max(1, Math.ceil(totalLista / ATENDIMENTOS_LIST_LIMIT));

  const aplicarFiltrosLista = async () => {
    await carregarLista(1);
  };

  const limparFiltrosLista = async () => {
    const vazio = "";
    setBusca(vazio);
    setStatusFiltro(vazio);
    setClinicaFiltro(vazio);
    setDataInicioFiltro(vazio);
    setDataFimFiltro(vazio);
    setDocumentacaoIncompletaFiltro(false);
    await carregarLista(1, {
      busca: vazio,
      status: vazio,
      clinicaId: vazio,
      dataInicio: vazio,
      dataFim: vazio,
      documentacaoIncompleta: false,
    });
  };

  return {
    lista,
    clinicaFiltroAplicado,
    busca,
    setBusca,
    statusFiltro,
    setStatusFiltro,
    clinicaFiltro,
    setClinicaFiltro,
    dataInicioFiltro,
    setDataInicioFiltro,
    dataFimFiltro,
    setDataFimFiltro,
    documentacaoIncompletaFiltro,
    setDocumentacaoIncompletaFiltro,
    paginaLista,
    totalLista,
    carregarLista,
    filtered,
    totalPaginasLista,
    aplicarFiltrosLista,
    limparFiltrosLista,
  };
}
