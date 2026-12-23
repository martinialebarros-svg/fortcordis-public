"use client";

import type { Dispatch, MutableRefObject, SetStateAction } from "react";
import api from "@/lib/axios";
import { extractApiErrorMessageSync } from "@/lib/api-error";
import { mergeAutoSavedFormState, reconcileExamsDuringSave } from "@/lib/atendimento-form-merge";
import type { Adendo, AtendimentoForm, ExameSolicitacao, PrescricaoCampoObrigatorio, PrescricaoItem, PrescricaoOrigem, ReceitaResumo, WorkspacePainel } from "../tipos";
import { buildAtendimentoPayload, buildPrescricaoPayload, emptyExam, hydrateFormFromDetail, serializeAtendimentoSnapshot, validarItensPrescricao } from "../utilitarios";

export interface UseSalvamentoAtendimentoParams {
  formRef: MutableRefObject<AtendimentoForm>;
  selecionadoRef: MutableRefObject<number | null>;
  abrirAtendimentoRequestIdRef: MutableRefObject<number>;
  atendimentoContextoAplicadoRef: MutableRefObject<number>;
  salvamentoAtendimentoEmVooRef: MutableRefObject<Promise<number | null> | null>;
  criandoAtendimentoAutomaticoRef: MutableRefObject<boolean>;
  hydratingFormRef: MutableRefObject<boolean>;
  draftRestoreRef: MutableRefObject<boolean>;
  lastPersistedSnapshotRef: MutableRefObject<string>;
  setForm: Dispatch<SetStateAction<AtendimentoForm>>;
  setSelecionado: Dispatch<SetStateAction<number | null>>;
  setSalvando: Dispatch<SetStateAction<boolean>>;
  setErro: Dispatch<SetStateAction<string>>;
  setSucesso: Dispatch<SetStateAction<string>>;
  setAutosaveState: Dispatch<SetStateAction<"idle" | "local" | "dirty" | "saving" | "saved" | "error">>;
  setAutosaveAt: Dispatch<SetStateAction<string>>;
  setWorkspacePainel: Dispatch<SetStateAction<WorkspacePainel>>;
  setPrescricaoValidationErrors: Dispatch<SetStateAction<Record<number, Partial<Record<PrescricaoCampoObrigatorio, string>>>>>;
  setPrescricaoOrigem: Dispatch<SetStateAction<PrescricaoOrigem | null>>;
  setDadosClinicosOrigem: Dispatch<SetStateAction<PrescricaoOrigem | null>>;
  setHistoricoEdicoesRevision: Dispatch<SetStateAction<number>>;
  setReceitas: Dispatch<SetStateAction<ReceitaResumo[]>>;
  setAdendos: Dispatch<SetStateAction<Adendo[]>>;
  paginaLista: number;
  carregarLista: (page?: number, filtrosOverride?: { busca?: string | undefined; status?: string | undefined; clinicaId?: string | undefined; dataInicio?: string | undefined; dataFim?: string | undefined; documentacaoIncompleta?: boolean | undefined; } | undefined) => Promise<void>;
  carregarHistoricoPaciente: (pacienteId: string | number, limite?: number) => Promise<void>;
  clearDraftStorage: (atendimentoId?: string | number | null | undefined) => void;
  gravarBackupLocalAtendimento: (formAtual: AtendimentoForm) => void;
  limparBackupConfirmado: (atendimentoId: number, enviado: AtendimentoForm) => void;
}

// Salvamento do atendimento: monta o payload a partir do formulario, cria o
// atendimento quando ainda nao existe, envia o PUT/POST, mescla a resposta no
// formulario e atualiza o estado do autosave e o backup local; e a fila que
// impede dois salvamentos simultaneos. Antes ficava em page.tsx. O corpo de
// cada funcao e o mesmo de antes. O estado e os efeitos do autosave continuam
// na pagina.
export function useSalvamentoAtendimento({
  formRef,
  selecionadoRef,
  abrirAtendimentoRequestIdRef,
  atendimentoContextoAplicadoRef,
  salvamentoAtendimentoEmVooRef,
  criandoAtendimentoAutomaticoRef,
  hydratingFormRef,
  draftRestoreRef,
  lastPersistedSnapshotRef,
  setForm,
  setSelecionado,
  setSalvando,
  setErro,
  setSucesso,
  setAutosaveState,
  setAutosaveAt,
  setWorkspacePainel,
  setPrescricaoValidationErrors,
  setPrescricaoOrigem,
  setDadosClinicosOrigem,
  setHistoricoEdicoesRevision,
  setReceitas,
  setAdendos,
  paginaLista,
  carregarLista,
  carregarHistoricoPaciente,
  clearDraftStorage,
  gravarBackupLocalAtendimento,
  limparBackupConfirmado,
}: UseSalvamentoAtendimentoParams) {
  const mesclarFormularioAposSalvar = (
    hydrated: AtendimentoForm,
    examesEnviados: ExameSolicitacao[],
    idsExclusaoEnviados: ReadonlySet<number>,
    prescricoesEnviadas: PrescricaoItem[]
  ) => {
    setForm((current) => {
      const examesReconciliados = reconcileExamsDuringSave(
        current.exames,
        examesEnviados,
        hydrated.exames,
        idsExclusaoEnviados
      );
      return mergeAutoSavedFormState(
        {
          ...current,
          exames: examesReconciliados.length > 0 ? examesReconciliados : [emptyExam()],
        },
        hydrated,
        prescricoesEnviadas
      );
    });
  };

  const executarSaveAtendimento = async (mode: "manual" | "autosave" = "manual") => {
    let criandoAutomaticamente = false;
    let atendimentoDoSave = selecionadoRef.current;
    const pacienteDoSave = formRef.current.paciente_id;
    const aberturaDoSave = abrirAtendimentoRequestIdRef.current;
    const contextoAplicadoDoSave = atendimentoContextoAplicadoRef.current;
    const contextoDoSaveAtual = () =>
      contextoAplicadoDoSave === atendimentoContextoAplicadoRef.current &&
      atendimentoDoSave === selecionadoRef.current &&
      pacienteDoSave === formRef.current.paciente_id;
    try {
      const currentForm = formRef.current;
      const isAutosave = mode === "autosave";
      if (!isAutosave) {
        const validacaoPrescricao = validarItensPrescricao(currentForm.prescricao_itens);
        setPrescricaoValidationErrors(validacaoPrescricao.errors);
        if (validacaoPrescricao.total > 0) {
          setWorkspacePainel("prescricao");
          setErro("Prescrição incompleta. Revise os campos obrigatórios dos medicamentos.");
          return null;
        }
      }
      if (!currentForm.paciente_id) {
        if (isAutosave) return;
        setErro("Selecione um paciente.");
        return null;
      }
      if (!isAutosave && !selecionadoRef.current && criandoAtendimentoAutomaticoRef.current) {
        // Um autosave ja esta criando este atendimento automaticamente (POST
        // em voo). Um clique manual em "Salvar" nesse intervalo nao pode
        // disparar um segundo POST e duplicar o atendimento.
        setErro("Aguarde a sincronizacao automatica terminar antes de salvar manualmente.");
        return null;
      }

      // Criacao automatica em modo autosave: guarda de idempotencia para nao
      // duplicar o atendimento se o debounce disparar de novo (ex.: usuario
      // continua digitando) enquanto o primeiro POST ainda esta em voo.
      // `criandoAutomaticamente` so vira true se ESTA chamada especifica
      // adquirir a trava - uma chamada bloqueada pelo guard abaixo nunca deve
      // liberar a trava de quem esta com o POST em voo.
      if (isAutosave && !selecionadoRef.current) {
        if (criandoAtendimentoAutomaticoRef.current) return;
        criandoAtendimentoAutomaticoRef.current = true;
        criandoAutomaticamente = true;
      }

      if (!isAutosave) {
        setSalvando(true);
      } else {
        setAutosaveState("saving");
      }

      const payload = buildAtendimentoPayload(currentForm);
      const idsExclusaoEnviados = new Set(
        payload.exames
          .filter((item) => item._destroy && item.id != null)
          .map((item) => Number(item.id))
      );
      const examesEnviados = currentForm.exames;
      let response;

      if (atendimentoDoSave) {
        response = await api.put(`/atendimentos/${atendimentoDoSave}`, payload);
      } else {
        response = await api.post("/atendimentos", payload);
      }
      const detalheSalvo: Record<string, any> = response.data || {};
      const atendimentoIdSalvo = detalheSalvo.id || atendimentoDoSave;

      // A receita complementar nao viaja no payload do atendimento; salva
      // aqui, pelo endpoint dela, e o resultado entra na hidratacao para o
      // editor nao voltar ao estado anterior ao PUT.
      if (currentForm.prescricao_alvo_id && atendimentoIdSalvo) {
        const corpoReceita: Record<string, any> = buildPrescricaoPayload(currentForm);
        const respostaReceita = await api.put(
          `/atendimentos/${atendimentoIdSalvo}/prescricoes/${currentForm.prescricao_alvo_id}`,
          corpoReceita
        );
        const receitaAtualizada = respostaReceita.data?.prescricao;
        if (receitaAtualizada) {
          detalheSalvo.prescricoes = (detalheSalvo.prescricoes || []).map((item: any) =>
            Number(item?.id) === Number(receitaAtualizada.id) ? receitaAtualizada : item
          );
        }
      }

      // O servidor pode ter salvo o registro anterior, mas sua resposta nao
      // pode hidratar outro paciente nem autorizar a continuacao de uma acao
      // (como finalizar/imprimir) depois que o contexto da tela mudou.
      if (!contextoDoSaveAtual()) return null;
      const hydrated = hydrateFormFromDetail(detalheSalvo, currentForm.prescricao_alvo_id);
      setAdendos(Array.isArray(detalheSalvo.adendos) ? detalheSalvo.adendos : []);
      setReceitas(Array.isArray(detalheSalvo.prescricoes) ? detalheSalvo.prescricoes : []);
      setHistoricoEdicoesRevision((value) => value + 1);
      if (atendimentoIdSalvo) limparBackupConfirmado(Number(atendimentoIdSalvo), currentForm);
      lastPersistedSnapshotRef.current = serializeAtendimentoSnapshot(hydrated);

      if (mode === "manual") {
        if (response.data?.id) {
          atendimentoDoSave = response.data.id;
          selecionadoRef.current = response.data.id;
          setSelecionado(response.data.id);
        }
        hydratingFormRef.current = true;
        // Mesmo merge do autosave, nao uma substituicao incondicional: o
        // payload enviado reflete o form de ANTES do await, entao uma edicao
        // feita pelo usuario durante o round-trip (o PUT/POST manual pode
        // levar segundos numa rede lenta, e nenhum campo de texto fica
        // desabilitado enquanto isso) nao pode ser apagada pela resposta do
        // servidor.
        mesclarFormularioAposSalvar(hydrated, examesEnviados, idsExclusaoEnviados, currentForm.prescricao_itens);
        clearDraftStorage();
        draftRestoreRef.current = true;
        setAutosaveState("saved");
        setAutosaveAt(response.data?.updated_at || response.data?.created_at || new Date().toISOString());
        setPrescricaoOrigem(null);
        setDadosClinicosOrigem(null);
        if (typeof window !== "undefined") {
          window.requestAnimationFrame(() => {
            hydratingFormRef.current = false;
            gravarBackupLocalAtendimento(formRef.current);
          });
        }
        if (aberturaDoSave !== abrirAtendimentoRequestIdRef.current) return null;
        setSucesso(selecionadoRef.current ? "Atendimento atualizado com sucesso." : "Atendimento criado com sucesso.");
        await carregarLista(paginaLista);
        if (!contextoDoSaveAtual() || aberturaDoSave !== abrirAtendimentoRequestIdRef.current) return null;
        if (hydrated.paciente_id) {
          await carregarHistoricoPaciente(hydrated.paciente_id);
        }
      } else {
        mesclarFormularioAposSalvar(hydrated, examesEnviados, idsExclusaoEnviados, currentForm.prescricao_itens);
        if (criandoAutomaticamente && response.data?.id) {
          // Primeiro POST automatico bem-sucedido: o atendimento passa a
          // existir no servidor, entao os saves seguintes viram PUT.
          atendimentoDoSave = response.data.id;
          selecionadoRef.current = response.data.id;
          setSelecionado(response.data.id);
          clearDraftStorage(response.data.id);
          draftRestoreRef.current = true;
        }
        setAutosaveState("saved");
        setAutosaveAt(response.data?.updated_at || response.data?.created_at || new Date().toISOString());
      }
      // Uma tentativa de abrir outro registro cancela a acao encadeada, mas
      // nao invalida o save do formulario ainda exibido se a abertura falhar.
      // Isto tambem preserva o id criado pelo primeiro POST, evitando duplicar
      // esse atendimento em um proximo autosave.
      if (!contextoDoSaveAtual() || aberturaDoSave !== abrirAtendimentoRequestIdRef.current) return null;
      setErro("");
      return response.data?.id || selecionadoRef.current || null;
    } catch (e: any) {
      if (!contextoDoSaveAtual()) return null;
      // Nada foi aplicado: devolver os exames marcados para exclusao a lista,
      // para nao deixar exame invisivel que continua existindo no prontuario.
      setForm((current) =>
        current.exames.some((item) => item._destroy)
          ? {
              ...current,
              exames: current.exames.map((item) =>
                item._destroy ? { ...item, _destroy: false } : item
              ),
            }
          : current
      );
      if (mode === "autosave") {
        setAutosaveState("error");
        setErro(extractApiErrorMessageSync(e, "Nao foi possivel sincronizar o atendimento."));
      } else {
        setErro(extractApiErrorMessageSync(e, "Erro ao salvar atendimento."));
      }
      return null;
    } finally {
      if (mode === "manual") {
        setSalvando(false);
      }
      if (criandoAutomaticamente) {
        criandoAtendimentoAutomaticoRef.current = false;
      }
    }
  };

  const saveAtendimento = async (mode: "manual" | "autosave" = "manual"): Promise<number | null> => {
    const emVoo = salvamentoAtendimentoEmVooRef.current;
    if (emVoo) {
      const aberturaAntesDaEspera = abrirAtendimentoRequestIdRef.current;
      const pacienteAntesDaEspera = formRef.current.paciente_id;
      // Nao dispara um segundo PUT/POST concorrente: espera o save em voo
      // terminar (ignorando seu erro, se houver) e entao refaz com o estado
      // mais atual do form, garantindo que a edicao mais recente sempre
      // acabe persistida, sem nunca ter duas requisicoes simultaneas.
      await emVoo.catch(() => null);
      if (
        aberturaAntesDaEspera !== abrirAtendimentoRequestIdRef.current ||
        pacienteAntesDaEspera !== formRef.current.paciente_id
      ) return null;
      return saveAtendimento(mode);
    }

    const promise = executarSaveAtendimento(mode);
    salvamentoAtendimentoEmVooRef.current = promise;
    try {
      return await promise;
    } finally {
      if (salvamentoAtendimentoEmVooRef.current === promise) {
        salvamentoAtendimentoEmVooRef.current = null;
      }
    }
  };

  return {
    saveAtendimento,
  };
}
