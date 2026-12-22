"use client";

import type { Dispatch, MutableRefObject, SetStateAction } from "react";
import type { Anexo, AtendimentoForm, CatalogoExame, ConfirmDialogOptions, ExameFiltroRapido, ExameFluxoStatus, ExameSolicitacao, PainelExame } from "../tipos";
import { emptyExam, getExameStateKey } from "../utilitarios";

export interface UseExamesFormularioAtendimentoParams {
  form: AtendimentoForm;
  setField: (name: keyof AtendimentoForm, value: any) => void;
  setForm: Dispatch<SetStateAction<AtendimentoForm>>;
  formRef: MutableRefObject<AtendimentoForm>;
  setErro: Dispatch<SetStateAction<string>>;
  setSucesso: Dispatch<SetStateAction<string>>;
  confirmarAcao: (opcoes: ConfirmDialogOptions) => Promise<boolean>;
  setExamesExpandidos: Dispatch<SetStateAction<Record<string, boolean>>>;
  setExameBusca: Dispatch<SetStateAction<string>>;
  setExameFiltroRapido: Dispatch<SetStateAction<ExameFiltroRapido>>;
  catalogoExamesPendentesRef: MutableRefObject<Set<number>>;
  painelExameAtual: PainelExame | null;
  examesVisiveis: { index: number; exame: ExameSolicitacao; anexosResultado: Anexo[]; flowStatus: ExameFluxoStatus; }[];
  buildExamFromCatalog: (item: CatalogoExame, painel?: PainelExame | null | undefined) => ExameSolicitacao;
  clearExamUploadDraft: (key: string) => void;
  clearExamUploadDrafts: () => void;
  clearExamDropState: (key: string) => void;
}

// Exames do formulario: as acoes que adicionam, atualizam, removem, expandem
// e recolhem os exames da solicitacao, que antes ficavam em page.tsx. O corpo
// de cada acao e o mesmo de antes. O estado continua na pagina.
export function useExamesFormularioAtendimento({
  form,
  setField,
  setForm,
  formRef,
  setErro,
  setSucesso,
  confirmarAcao,
  setExamesExpandidos,
  setExameBusca,
  setExameFiltroRapido,
  catalogoExamesPendentesRef,
  painelExameAtual,
  examesVisiveis,
  buildExamFromCatalog,
  clearExamUploadDraft,
  clearExamUploadDrafts,
  clearExamDropState,
}: UseExamesFormularioAtendimentoParams) {
  const expandirApenasPrimeiroExame = (exames: ExameSolicitacao[]) => {
    setExamesExpandidos(exames.length ? { [getExameStateKey(exames[0])]: true } : {});
  };

  const mergeExamesNoFormulario = (novosExames: ExameSolicitacao[]) => {
    if (!novosExames.length) return;
    const base = form.exames.length === 1 && !(form.exames[0].tipo_exame || "").trim() ? [] : form.exames;
    setField("exames", [...base, ...novosExames]);
    setExameFiltroRapido("todos");
    setExamesExpandidos((prev) => {
      const next = { ...prev };
      novosExames.forEach((exame) => {
        next[getExameStateKey(exame)] = true;
      });
      return next;
    });
  };

  const removerExame = async (index: number) => {
    const exame = form.exames[index];
    if (!exame) return;

    const key = getExameStateKey(exame);
    clearExamUploadDraft(key);
    clearExamDropState(key);

    // Exame ja persistido some do prontuario apenas por marcacao explicita, com
    // confirmacao. Exame que nunca foi salvo sai so do estado local.
    if (exame.id) {
      const nome = (exame.tipo_exame || "").trim() || "sem nome";
      if (
        !(await confirmarAcao({
          titulo: "Excluir exame do prontuario?",
          descricao: `Excluir o exame "${nome}" do prontuario? A exclusao e aplicada no proximo salvamento.`,
          variante: "destructive",
          confirmLabel: "Excluir",
        }))
      ) {
        return;
      }
      const atualizados = form.exames.map((item, itemIndex) =>
        itemIndex === index ? { ...item, _destroy: true } : item
      );
      setField("exames", atualizados);
      expandirApenasPrimeiroExame(atualizados.filter((item) => !item._destroy));
      setSucesso(`Exame "${nome}" marcado para exclusao.`);
      setErro("");
      return;
    }

    const restantes = form.exames.filter((_, itemIndex) => itemIndex !== index);
    const proximosExames = restantes.length > 0 ? restantes : [emptyExam()];
    setField("exames", proximosExames);
    expandirApenasPrimeiroExame(proximosExames);
  };

  const aplicarExameAtualizado = (exameAtualizado: ExameSolicitacao | null | undefined) => {
    if (!exameAtualizado?.id) return;
    setForm((current) => ({
      ...current,
      exames: current.exames.map((item) =>
        item.id === exameAtualizado.id ? { ...item, ...exameAtualizado } : item
      ),
    }));
  };

  const atualizarExame = (index: number, updates: Partial<ExameSolicitacao>) => {
    setField(
      "exames",
      form.exames.map((item, itemIndex) => (itemIndex === index ? { ...item, ...updates } : item))
    );
  };

  const adicionarExameDoCatalogo = (item: CatalogoExame) => {
    const exameExistente = formRef.current.exames.find(
      (exame) => !exame._destroy && Number(exame.catalogo_exame_id || 0) === item.id
    );
    if (exameExistente || catalogoExamesPendentesRef.current.has(item.id)) {
      setExameBusca("");
      setExameFiltroRapido("todos");
      if (exameExistente) {
        setExamesExpandidos((prev) => ({ ...prev, [getExameStateKey(exameExistente)]: true }));
      }
      setSucesso(`Exame "${item.nome}" ja esta na solicitacao.`);
      return;
    }
    catalogoExamesPendentesRef.current.add(item.id);
    mergeExamesNoFormulario([buildExamFromCatalog(item)]);
    setExameBusca("");
    setSucesso(`Exame "${item.nome}" adicionado a solicitacao.`);
  };

  const aplicarPainelExames = () => {
    if (!painelExameAtual) return;

    const examesExistentes = new Set(
      form.exames
        .map((item) => item.catalogo_exame_id)
        .filter((value): value is number => Number.isFinite(value as number) && Number(value) > 0)
    );

    const novosExames = painelExameAtual.itens
      .filter((item) => !examesExistentes.has(item.catalogo_exame_id))
      .map((item) =>
        buildExamFromCatalog(
          {
            id: item.catalogo_exame_id,
            codigo: item.codigo,
            nome: item.nome,
            categoria: item.categoria,
            subcategoria: item.subcategoria,
            especie_alvo: "",
            prioridade_padrao: item.prioridade_padrao,
            valor_padrao: item.valor_padrao,
            preparo: item.preparo,
            observacoes_padrao: item.observacoes_padrao,
            sinonimos: [],
            ativo: 1,
          },
          painelExameAtual
        )
      );

    if (!novosExames.length) {
      setSucesso(`Todos os exames do painel "${painelExameAtual.nome}" ja estao na solicitacao.`);
      return;
    }

    mergeExamesNoFormulario(novosExames);
    setSucesso(`Painel "${painelExameAtual.nome}" aplicado com ${novosExames.length} exame(s).`);
  };

  const expandirTodosExames = () => {
    const next = examesVisiveis.reduce<Record<string, boolean>>((acc, item) => {
      acc[getExameStateKey(item.exame)] = true;
      return acc;
    }, {});
    setExamesExpandidos(next);
  };

  const colapsarTodosExames = () => {
    const next = examesVisiveis.reduce<Record<string, boolean>>((acc, item) => {
      acc[getExameStateKey(item.exame)] = false;
      return acc;
    }, {});
    setExamesExpandidos(next);
  };

  const removerExamesVazios = () => {
    const temConteudo = (item: ExameSolicitacao) => {
      if ((item.tipo_exame || "").trim()) return true;
      if ((item.observacoes || "").trim()) return true;
      if ((item.resultado || "").trim()) return true;
      if ((item.preparo || "").trim()) return true;
      if (item.catalogo_exame_id || item.painel_exame_id) return true;
      if ((item.anexos_resultado || []).length > 0) return true;
      return false;
    };
    // Exame vazio ja persistido e marcado para exclusao; exame vazio que nunca
    // foi salvo sai apenas do estado local.
    const next = form.exames
      .filter((item) => temConteudo(item) || Boolean(item.id))
      .map((item) => (temConteudo(item) ? item : { ...item, _destroy: true }));
    clearExamUploadDrafts();
    const restantes = next.filter((item) => !item._destroy);
    const proximosExames = restantes.length > 0 ? next : [...next, emptyExam()];
    setField("exames", proximosExames);
    expandirApenasPrimeiroExame(proximosExames.filter((item) => !item._destroy));
  };

  return {
    removerExame,
    aplicarExameAtualizado,
    atualizarExame,
    adicionarExameDoCatalogo,
    mergeExamesNoFormulario,
    aplicarPainelExames,
    expandirTodosExames,
    colapsarTodosExames,
    removerExamesVazios,
  };
}
