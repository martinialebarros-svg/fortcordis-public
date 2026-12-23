"use client";

import type { Dispatch, SetStateAction } from "react";
import api from "@/lib/axios";
import { extractApiErrorMessage } from "@/lib/api-error";
import { removeCatalogoExame, upsertCatalogoExame } from "@/lib/catalogo-exames";
import type { AtendimentoForm, CatalogoExame, CatalogoExameCustomPayload, ConfirmDialogOptions, ExameSolicitacao, PainelExame } from "../tipos";

export interface UseCatalogoPaineisAtendimentoParams {
  form: AtendimentoForm;
  catalogoExames: CatalogoExame[];
  setCatalogoExames: Dispatch<SetStateAction<CatalogoExame[]>>;
  setPaineisExames: Dispatch<SetStateAction<PainelExame[]>>;
  setCustomPaineis: Dispatch<SetStateAction<PainelExame[]>>;
  setErro: Dispatch<SetStateAction<string>>;
  setSucesso: Dispatch<SetStateAction<string>>;
  confirmarAcao: (opcoes: ConfirmDialogOptions) => Promise<boolean>;
  painelFormNome: string;
  setPainelFormNome: Dispatch<SetStateAction<string>>;
  painelFormCategoria: string;
  setPainelFormCategoria: Dispatch<SetStateAction<string>>;
  painelFormItens: number[];
  setPainelFormItens: Dispatch<SetStateAction<number[]>>;
  setPainelFormSearch: Dispatch<SetStateAction<string>>;
  setPainelFormErro: Dispatch<SetStateAction<string>>;
  setPainelModalMode: Dispatch<SetStateAction<"list" | "create" | "edit">>;
  painelEmEdicao: PainelExame | null;
  setPainelEmEdicao: Dispatch<SetStateAction<PainelExame | null>>;
  buildExamFromCatalog: (item: CatalogoExame, painel?: PainelExame | null | undefined) => ExameSolicitacao;
  mergeExamesNoFormulario: (novosExames: ExameSolicitacao[]) => void;
}

// Catalogo de exames e paineis de exames do atendimento: carregar os paineis
// personalizados, criar, editar e remover exames do catalogo e paineis, e
// aplicar um painel na solicitacao de exames. Antes ficavam em page.tsx. O
// corpo de cada acao e o mesmo de antes. O estado continua na pagina.
export function useCatalogoPaineisAtendimento({
  form,
  catalogoExames,
  setCatalogoExames,
  setPaineisExames,
  setCustomPaineis,
  setErro,
  setSucesso,
  confirmarAcao,
  painelFormNome,
  setPainelFormNome,
  painelFormCategoria,
  setPainelFormCategoria,
  painelFormItens,
  setPainelFormItens,
  setPainelFormSearch,
  setPainelFormErro,
  setPainelModalMode,
  painelEmEdicao,
  setPainelEmEdicao,
  buildExamFromCatalog,
  mergeExamesNoFormulario,
}: UseCatalogoPaineisAtendimentoParams) {
  const carregarCustomPaineis = async () => {
    try {
      const response = await api.get<PainelExame[]>("/atendimentos/paineis");
      setCustomPaineis(response.data || []);
    } catch {
      setErro("Erro ao carregar paineis customizados.");
    }
  };

  const atualizarExameCatalogoNosPaineis = (
    paineis: PainelExame[],
    exame: CatalogoExame
  ): PainelExame[] =>
    paineis.map((painel) => ({
      ...painel,
      itens: painel.itens.map((item) =>
        item.catalogo_exame_id === exame.id
          ? {
              ...item,
              codigo: exame.codigo,
              nome: exame.nome,
              categoria: exame.categoria,
              subcategoria: exame.subcategoria,
              prioridade_padrao: exame.prioridade_padrao,
              valor_padrao: exame.valor_padrao,
              preparo: exame.preparo,
              observacoes_padrao: exame.observacoes_padrao,
            }
          : item
      ),
    }));

  const salvarCatalogoExameCustomizado = async (
    payload: CatalogoExameCustomPayload,
    exameId?: number
  ): Promise<{ ok: true; item: CatalogoExame } | { ok: false; error: string }> => {
    try {
      const response = exameId
        ? await api.put<CatalogoExame>(`/atendimentos/exames/catalogo/${exameId}`, payload)
        : await api.post<CatalogoExame>("/atendimentos/exames/catalogo", payload);
      const item = response.data;
      setCatalogoExames((current) => upsertCatalogoExame(current, item));
      setPaineisExames((current) => atualizarExameCatalogoNosPaineis(current, item));
      setCustomPaineis((current) => atualizarExameCatalogoNosPaineis(current, item));
      setSucesso(
        exameId
          ? `Exame "${item.nome}" atualizado no catalogo.`
          : `Exame "${item.nome}" adicionado ao catalogo.`
      );
      setErro("");
      return { ok: true, item };
    } catch (error: any) {
      return {
        ok: false,
        error: await extractApiErrorMessage(error, "Nao foi possivel salvar o exame no catalogo."),
      };
    }
  };

  const excluirCatalogoExameCustomizado = async (
    exame: CatalogoExame
  ): Promise<{ ok: boolean; error?: string }> => {
    if (
      !(await confirmarAcao({
        titulo: "Remover exame do catalogo?",
        descricao: `Remover "${exame.nome}" do catalogo e dos paineis que o utilizam? Solicitacoes clinicas ja registradas serao preservadas.`,
        variante: "destructive",
        confirmLabel: "Remover",
      }))
    ) {
      return { ok: false };
    }

    try {
      await api.delete(`/atendimentos/exames/catalogo/${exame.id}`);
      setCatalogoExames((current) => removeCatalogoExame(current, exame.id));
      const removerDosPaineis = (paineis: PainelExame[]) =>
        paineis.map((painel) => ({
          ...painel,
          itens: painel.itens.filter((item) => item.catalogo_exame_id !== exame.id),
        }));
      setPaineisExames(removerDosPaineis);
      setCustomPaineis(removerDosPaineis);
      setPainelFormItens((current) => current.filter((id) => id !== exame.id));
      setSucesso(`Exame "${exame.nome}" removido do catalogo.`);
      setErro("");
      return { ok: true };
    } catch (error: any) {
      return {
        ok: false,
        error: await extractApiErrorMessage(error, "Nao foi possivel remover o exame do catalogo."),
      };
    }
  };

  const salvarPainelExame = async (formMode: "create" | "edit" = "create") => {
    const nome = painelFormNome.trim();
    if (!nome) {
      setPainelFormErro("Informe um nome para o painel.");
      return;
    }

    const examesSelecionados = painelFormItens
      .map((exameId) => {
        const found = catalogoExames.find((e) => e.id === exameId);
        return found || null;
      })
      .filter((e): e is NonNullable<typeof e> => e !== null);

    if (formMode === "create") {
      try {
        const payload = {
          nome,
          categoria: painelFormCategoria,
          especie_alvo: "",
          observacoes: "",
          itens: examesSelecionados.map((e) => ({ catalogo_exame_id: e.id, ordem: 0 })),
        };
        await api.post("/atendimentos/paineis", payload);
        setSucesso(`Painel "${nome}" criado com sucesso.`);
        await carregarCustomPaineis();
        setPainelModalMode("list");
        setPainelFormNome("");
        setPainelFormCategoria("");
        setPainelFormItens([]);
        setPainelFormErro("");
      } catch (error: any) {
        setPainelFormErro(await extractApiErrorMessage(error, "Erro ao criar painel. Tente novamente."));
      }
    } else if (formMode === "edit" && painelEmEdicao) {
      try {
        const payload = {
          nome,
          categoria: painelFormCategoria,
          especie_alvo: "",
          observacoes: "",
          ativo: 1,
          itens: examesSelecionados.map((e) => ({ catalogo_exame_id: e.id, ordem: 0 })),
        };
        await api.put(`/atendimentos/paineis/${painelEmEdicao.id}`, payload);
        setSucesso(`Painel "${nome}" atualizado com sucesso.`);
        await carregarCustomPaineis();
        setPainelModalMode("list");
        setPainelFormNome("");
        setPainelFormCategoria("");
        setPainelFormItens([]);
        setPainelFormErro("");
        setPainelEmEdicao(null);
      } catch (error: any) {
        setPainelFormErro(await extractApiErrorMessage(error, "Erro ao atualizar painel. Tente novamente."));
      }
    }
  };

  const excluirPainelExame = async (painelId: number) => {
    if (
      !(await confirmarAcao({
        titulo: "Excluir painel de exames?",
        descricao: "Tem certeza que deseja excluir este painel? Esta acao nao pode ser desfeita.",
        variante: "destructive",
        confirmLabel: "Excluir",
      }))
    ) {
      return;
    }
    try {
      await api.delete(`/atendimentos/paineis/${painelId}`);
      setSucesso("Painel removido com sucesso.");
      await carregarCustomPaineis();
    } catch {
      setErro("Erro ao excluir painel. Tente novamente.");
    }
  };

  const editarPainelExame = (painel: PainelExame) => {
    setPainelEmEdicao(painel);
    setPainelFormNome(painel.nome);
    setPainelFormCategoria(painel.categoria || "");
    setPainelFormItens(painel.itens.map((i: any) => i.catalogo_exame_id));
    setPainelFormSearch("");
    setPainelFormErro("");
    setPainelModalMode("edit");
  };

  const aplicarPainel = (painel: PainelExame) => {
    if (!painel.itens?.length) {
      setErro(`O painel "${painel.nome}" nao tem exames definidos.`);
      return;
    }
    const existentes = new Set(
      form.exames
        .filter((item) => (item.tipo_exame || "").trim())
        .map((item) =>
          [
            item.catalogo_exame_id || "",
            (item.tipo_exame || "").trim().toLowerCase(),
            item.painel_exame_id || "",
            item.prioridade || "",
          ].join("|")
        )
    );

    const novosExames = painel.itens
      .map((item: any) =>
        buildExamFromCatalog(
          {
            id: item.catalogo_exame_id,
            codigo: item.codigo || "",
            nome: item.nome || "",
            categoria: item.categoria || "",
            subcategoria: item.subcategoria || "",
            especie_alvo: "",
            prioridade_padrao: item.prioridade_padrao || "Rotina",
            valor_padrao: item.valor_padrao || 0,
            preparo: item.preparo || "",
            observacoes_padrao: item.observacoes_padrao || "",
            sinonimos: [],
            ativo: 1,
          },
          painel
        )
      )
      .filter((item) => {
        const identity = [
          item.catalogo_exame_id || "",
          (item.tipo_exame || "").trim().toLowerCase(),
          item.painel_exame_id || "",
          item.prioridade || "",
        ].join("|");
        return !existentes.has(identity);
      });

    if (!novosExames.length) {
      setSucesso(`Todos os exames do painel "${painel.nome}" ja estao na solicitacao.`);
      setErro("");
      return;
    }

    mergeExamesNoFormulario(novosExames);
    setSucesso(`Painel "${painel.nome}" aplicado com ${novosExames.length} item(ns).`);
    setErro("");
  };

  return {
    carregarCustomPaineis,
    salvarCatalogoExameCustomizado,
    excluirCatalogoExameCustomizado,
    salvarPainelExame,
    excluirPainelExame,
    editarPainelExame,
    aplicarPainel,
  };
}
