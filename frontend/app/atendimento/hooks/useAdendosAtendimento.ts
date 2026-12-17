"use client";

import { useState, type Dispatch, type MutableRefObject, type SetStateAction } from "react";
import api from "@/lib/axios";
import { extractApiErrorMessageSync } from "@/lib/api-error";
import type { Adendo, AdendoTipo, WorkspacePainel } from "../tipos";

export interface UseAdendosAtendimentoParams {
  selecionado: number | null;
  selecionadoRef: MutableRefObject<number | null>;
  setErro: Dispatch<SetStateAction<string>>;
  setSucesso: Dispatch<SetStateAction<string>>;
  setWorkspacePainel: Dispatch<SetStateAction<WorkspacePainel>>;
  uploadAnexoArquivo: (
    file: File,
    options?: {
      exameId?: number | null;
      evolucaoId?: number | null;
      tipo?: string;
      descricao?: string;
      uploadKey?: string;
      skipReset?: boolean;
    },
  ) => Promise<boolean>;
  abrirAtendimento: (id: number) => Promise<void>;
}

// Adendos do atendimento (continuidade pos-alta): estado e acoes que antes
// ficavam em page.tsx. O corpo de cada acao e o mesmo de antes.
export function useAdendosAtendimento({
  selecionado,
  selecionadoRef,
  setErro,
  setSucesso,
  setWorkspacePainel,
  uploadAnexoArquivo,
  abrirAtendimento,
}: UseAdendosAtendimentoParams) {
  // Continuidade pos-alta. Fica fora de `form` de proposito: o autosave do
  // prontuario serializa `form` inteiro, e adendo nao e campo de formulario -
  // e registro proprio, com endpoint proprio.
  const [adendos, setAdendos] = useState<Adendo[]>([]);
  const [adendoFormAberto, setAdendoFormAberto] = useState(false);
  const [adendoForm, setAdendoForm] = useState<{ tipo: AdendoTipo; titulo: string; descricao: string }>({
    tipo: "resultado_exame",
    titulo: "",
    descricao: "",
  });
  const [criandoAdendo, setCriandoAdendo] = useState(false);
  // Exame escolhido no card de cada adendo na hora de anexar o arquivo.
  const [exameDoAdendo, setExameDoAdendo] = useState<Record<number, string>>({});

  const carregarAdendos = async (atendimentoId?: number | null) => {
    const alvo = atendimentoId ?? selecionadoRef.current;
    if (!alvo) return;
    try {
      const response = await api.get(`/atendimentos/${alvo}/adendos`);
      setAdendos(Array.isArray(response.data?.items) ? response.data.items : []);
    } catch (e: any) {
      setErro(extractApiErrorMessageSync(e, "Nao foi possivel carregar os adendos."));
    }
  };

  const criarAdendo = async (): Promise<Adendo | null> => {
    if (!selecionado) {
      setErro("Salve o atendimento antes de registrar um adendo.");
      return null;
    }
    const descricao = adendoForm.descricao.trim();
    if (descricao.length < 2) {
      setErro("Descreva o que esta sendo acrescentado ao atendimento.");
      return null;
    }

    setCriandoAdendo(true);
    try {
      const response = await api.post(`/atendimentos/${selecionado}/adendos`, {
        tipo: adendoForm.tipo,
        titulo: adendoForm.titulo.trim(),
        descricao,
      });
      const criado: Adendo | null = response.data?.adendo || null;
      if (criado) {
        setAdendos((prev) => [criado, ...prev]);
      }
      setAdendoForm((current) => ({ ...current, titulo: "", descricao: "" }));
      setAdendoFormAberto(false);
      setErro("");
      setSucesso(
        criado?.pos_conclusao
          ? "Adendo registrado no atendimento. O registro original permanece intacto."
          : "Adendo registrado no atendimento."
      );
      return criado;
    } catch (e: any) {
      setErro(extractApiErrorMessageSync(e, "Nao foi possivel registrar o adendo."));
      return null;
    } finally {
      setCriandoAdendo(false);
    }
  };

  const anexarArquivoNoAdendo = async (adendo: Adendo, files: File[]) => {
    const arquivos = files.filter(Boolean);
    if (arquivos.length === 0) return;
    const exameIdBruto = exameDoAdendo[adendo.id];
    const exameId = exameIdBruto ? Number(exameIdBruto) : null;

    let algumEnviado = false;
    for (const arquivo of arquivos) {
      const enviado = await uploadAnexoArquivo(arquivo, {
        evolucaoId: adendo.id,
        exameId,
        tipo: "documento",
        descricao: adendo.titulo || "Adendo",
        skipReset: true,
      });
      if (!enviado) break;
      algumEnviado = true;
    }

    if (algumEnviado) {
      // Recarrega do servidor em vez de remontar na mao: o vinculo com o exame
      // muda o status dele, e o adendo passa a ter anexo proprio.
      await carregarAdendos();
      if (selecionadoRef.current) {
        await abrirAtendimento(selecionadoRef.current);
      }
    }
  };

  const abrirRegistroDeAdendo = () => {
    setWorkspacePainel("documentos");
    setAdendoFormAberto(true);
  };

  return {
    adendos,
    setAdendos,
    adendoFormAberto,
    setAdendoFormAberto,
    adendoForm,
    setAdendoForm,
    criandoAdendo,
    exameDoAdendo,
    setExameDoAdendo,
    carregarAdendos,
    criarAdendo,
    anexarArquivoNoAdendo,
    abrirRegistroDeAdendo,
  };
}
