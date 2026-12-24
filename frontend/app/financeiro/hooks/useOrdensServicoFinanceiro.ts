"use client";

import type { Dispatch, MutableRefObject, SetStateAction } from "react";
import api from "@/lib/axios";
import type { FinanceiroLoadOrigin } from "@/lib/financeiro-loading";
import type { OrdemServico } from "../tipos";
import { formatarValor, parseNovoValorFinalOS, toMoneyInput } from "../utilitarios";

// Formato do formulario de edicao de OS que a pagina guarda no estado.
interface FormEditarOS {
  clinica_id: string;
  servico_id: string;
  tipo_horario: string;
  desconto: number;
  observacoes: string;
}

export interface UseOrdensServicoFinanceiroParams {
  carregarDados: (origem?: FinanceiroLoadOrigin) => Promise<void>;
  recarregarOSComGrupoAberto: () => Promise<void>;
  selecaoEpochRef: MutableRefObject<number>;
  setOsSelecionadasBaixa: Dispatch<SetStateAction<number[]>>;
  setOsHighlightId: Dispatch<SetStateAction<number | null>>;
  setOsHighlightUntil: Dispatch<SetStateAction<number>>;
  modalEditarOS: import("/home/user/wt-financeiro/frontend/app/financeiro/tipos").OrdemServico | null;
  setModalEditarOS: Dispatch<SetStateAction<import("/home/user/wt-financeiro/frontend/app/financeiro/tipos").OrdemServico | null>>;
  formEditarOS: FormEditarOS;
  setFormEditarOS: Dispatch<SetStateAction<FormEditarOS>>;
  setSalvandoOS: Dispatch<SetStateAction<boolean>>;
  modalAjustarValorOS: import("/home/user/wt-financeiro/frontend/app/financeiro/tipos").OrdemServico | null;
  setModalAjustarValorOS: Dispatch<SetStateAction<import("/home/user/wt-financeiro/frontend/app/financeiro/tipos").OrdemServico | null>>;
  novoValorFinalOS: string;
  setNovoValorFinalOS: Dispatch<SetStateAction<string>>;
  motivoAjusteOS: string;
  setMotivoAjusteOS: Dispatch<SetStateAction<string>>;
  setErroAjusteOS: Dispatch<SetStateAction<string>>;
  setMensagemAjusteOS: Dispatch<SetStateAction<string>>;
  carregandoAjusteOS: boolean;
  setCarregandoAjusteOS: Dispatch<SetStateAction<boolean>>;
  ajusteOSConferido: boolean;
  setAjusteOSConferido: Dispatch<SetStateAction<boolean>>;
  salvandoAjusteOS: boolean;
  setSalvandoAjusteOS: Dispatch<SetStateAction<boolean>>;
  ajusteRequestIdRef: MutableRefObject<number>;
}

// Ordens de servico na aba Ordens: editar uma OS, ajustar o valor final de uma
// OS pendente e cancelar ou excluir uma OS. Antes ficava em page.tsx. O corpo
// de cada funcao e o mesmo de antes; o estado das janelas e a recarga da lista
// continuam na pagina.
export function useOrdensServicoFinanceiro({
  carregarDados,
  recarregarOSComGrupoAberto,
  selecaoEpochRef,
  setOsSelecionadasBaixa,
  setOsHighlightId,
  setOsHighlightUntil,
  modalEditarOS,
  setModalEditarOS,
  formEditarOS,
  setFormEditarOS,
  setSalvandoOS,
  modalAjustarValorOS,
  setModalAjustarValorOS,
  novoValorFinalOS,
  setNovoValorFinalOS,
  motivoAjusteOS,
  setMotivoAjusteOS,
  setErroAjusteOS,
  setMensagemAjusteOS,
  carregandoAjusteOS,
  setCarregandoAjusteOS,
  ajusteOSConferido,
  setAjusteOSConferido,
  salvandoAjusteOS,
  setSalvandoAjusteOS,
  ajusteRequestIdRef,
}: UseOrdensServicoFinanceiroParams) {
  const handleEditarOS = (os: OrdemServico) => {
    setModalEditarOS(os);
    setFormEditarOS({
      clinica_id: os.clinica_id ? String(os.clinica_id) : "",
      servico_id: os.servico_id ? String(os.servico_id) : "",
      tipo_horario: os.tipo_horario || "comercial",
      desconto: Number(os.desconto || 0),
      observacoes: os.observacoes || "",
    });
  };

  const fecharAjusteValorOS = () => {
    if (salvandoAjusteOS) return;
    ajusteRequestIdRef.current += 1;
    setModalAjustarValorOS(null);
    setErroAjusteOS("");
  };

  const abrirAjusteValorOS = async (os: OrdemServico) => {
    const requestId = ++ajusteRequestIdRef.current;
    setModalAjustarValorOS(os);
    setNovoValorFinalOS("");
    setMotivoAjusteOS("");
    setErroAjusteOS("");
    setMensagemAjusteOS("");
    setCarregandoAjusteOS(true);
    setAjusteOSConferido(false);
    try {
      const atual = (await api.get<OrdemServico>(`/ordens-servico/${os.id}`)).data;
      if (requestId !== ajusteRequestIdRef.current) return;
      setModalAjustarValorOS(atual);
      if (atual.status !== "Pendente") {
        setErroAjusteOS("Esta OS nao esta mais pendente. Atualize a lista antes de ajustar o valor.");
        return;
      }
      setNovoValorFinalOS(toMoneyInput(Number(atual.valor_final || 0)));
      setAjusteOSConferido(true);
    } catch (error: any) {
      if (requestId !== ajusteRequestIdRef.current) return;
      setErroAjusteOS(error?.userMessage || "Nao foi possivel conferir a OS. Feche o ajuste e tente novamente.");
    } finally {
      if (requestId === ajusteRequestIdRef.current) setCarregandoAjusteOS(false);
    }
  };

  const confirmarAjusteValorOS = async () => {
    const os = modalAjustarValorOS;
    if (!os || !ajusteOSConferido || carregandoAjusteOS || salvandoAjusteOS) return;
    if (os.status !== "Pendente") {
      setErroAjusteOS("Esta OS nao esta mais pendente. Atualize a lista antes de ajustar o valor.");
      return;
    }
    const novoValor = parseNovoValorFinalOS(novoValorFinalOS);
    if (novoValor === null) {
      setErroAjusteOS("Informe um valor final maior que zero, com ate duas casas decimais.");
      return;
    }
    const valorAtual = Math.round(Number(os.valor_final || 0) * 100) / 100;
    const descontoCentavos = Math.round(Number(os.desconto || 0) * 100);
    if (Math.round(novoValor * 100) + descontoCentavos > 9_999_999_999) {
      setErroAjusteOS("O valor final somado ao desconto excede o limite permitido para a OS.");
      return;
    }
    if (novoValor === valorAtual) {
      setErroAjusteOS("O novo valor deve ser diferente do valor atual da OS.");
      return;
    }
    const motivo = motivoAjusteOS.trim();
    if (!motivo) {
      setErroAjusteOS("Informe o motivo do ajuste para registrar a alteracao.");
      return;
    }
    if (motivo.length > 500) {
      setErroAjusteOS("O motivo deve ter no maximo 500 caracteres.");
      return;
    }

    setErroAjusteOS("");
    setSalvandoAjusteOS(true);
    try {
      await api.patch(`/ordens-servico/${os.id}/ajustar-valor`, {
        valor_final_esperado: valorAtual,
        novo_valor_final: novoValor,
        motivo,
      });
      ajusteRequestIdRef.current += 1;
      setModalAjustarValorOS(null);
      setOsSelecionadasBaixa([]);
      selecaoEpochRef.current += 1;
      setMensagemAjusteOS(`Valor da OS ${os.numero_os} ajustado para ${formatarValor(novoValor)}.`);

      await recarregarOSComGrupoAberto();
      setOsHighlightId(os.id);
      setOsHighlightUntil(Date.now() + 25000);
    } catch (error: any) {
      if (error?.response?.status === 409) {
        setErroAjusteOS("Esta OS mudou desde a conferencia. Recarregue a OS e confira o valor antes de tentar novamente.");
      } else {
        const detalhe = error?.response?.data?.detail;
        const mensagem = typeof detalhe === "string" ? detalhe :
          Array.isArray(detalhe) ? detalhe.map((item: { msg?: string }) => item.msg).filter(Boolean).join("; ") : "";
        setErroAjusteOS(error?.userMessage || mensagem || "Nao foi possivel ajustar o valor da OS.");
      }
    } finally {
      setSalvandoAjusteOS(false);
    }
  };

  const salvarEdicaoOS = async () => {
    if (!modalEditarOS) return;
    const osDomiciliar = modalEditarOS.origem_atendimento === "domiciliar";
    const clinicaAlterada = !osDomiciliar && formEditarOS.clinica_id !== String(modalEditarOS.clinica_id || "");
    const servicoAlterado = formEditarOS.servico_id !== String(modalEditarOS.servico_id || "");
    if ((clinicaAlterada && !formEditarOS.clinica_id) || (servicoAlterado && !formEditarOS.servico_id)) {
      alert(
        osDomiciliar
          ? "Selecione o servico para atualizar a OS domiciliar."
          : "Selecione clinica e servico para atualizar a OS."
      );
      return;
    }

    try {
      setSalvandoOS(true);
      const payload: Record<string, unknown> = {};
      if (clinicaAlterada) {
        payload.clinica_id = Number(formEditarOS.clinica_id);
      }
      if (servicoAlterado) payload.servico_id = Number(formEditarOS.servico_id);
      if (formEditarOS.tipo_horario !== (modalEditarOS.tipo_horario || "comercial")) {
        payload.tipo_horario = formEditarOS.tipo_horario;
      }
      if (Math.round(Number(formEditarOS.desconto || 0) * 100) !== Math.round(Number(modalEditarOS.desconto || 0) * 100)) {
        payload.desconto = Number(formEditarOS.desconto || 0);
      }
      if (formEditarOS.observacoes !== (modalEditarOS.observacoes || "")) {
        payload.observacoes = formEditarOS.observacoes;
      }
      if (Object.keys(payload).length === 0) {
        setModalEditarOS(null);
        return;
      }
      await api.put(`/ordens-servico/${modalEditarOS.id}`, payload);
      setModalEditarOS(null);
      alert("OS atualizada com sucesso!");
      carregarDados();
    } catch (error: any) {
      console.error("Erro ao atualizar OS:", error);
      alert("Erro ao atualizar OS: " + (error.response?.data?.detail || error.message));
    } finally {
      setSalvandoOS(false);
    }
  };

  const handleExcluirOS = async (os: OrdemServico) => {
    if (os.laudo_id) {
      if (os.status !== "Pendente") {
        alert(os.status === "Pago"
          ? "Desfaca o recebimento antes de cancelar a OS vinculada ao laudo."
          : "Esta OS vinculada ao laudo ja esta cancelada.");
        return;
      }
      if (!confirm(`Cancelar a OS ${os.numero_os}? O laudo e o historico do envio serao preservados.`)) return;
      try {
        await api.put(`/ordens-servico/${os.id}`, { status: "Cancelado" });
        alert("OS cancelada com sucesso!");
        carregarDados();
      } catch (error: any) {
        console.error("Erro ao cancelar OS:", error);
        alert("Erro ao cancelar OS: " + (error.response?.data?.detail || error.message));
      }
      return;
    }
    if (!confirm(`Tem certeza que deseja excluir a OS ${os.numero_os}?`)) return;
    
    try {
      await api.delete(`/ordens-servico/${os.id}`);
      alert("OS excluida com sucesso!");
      carregarDados();
    } catch (error: any) {
      console.error("Erro ao excluir OS:", error);
      alert("Erro ao excluir OS: " + (error.response?.data?.detail || error.message));
    }
  };

  return {
    handleEditarOS,
    fecharAjusteValorOS,
    abrirAjusteValorOS,
    confirmarAjusteValorOS,
    salvarEdicaoOS,
    handleExcluirOS,
  };
}
