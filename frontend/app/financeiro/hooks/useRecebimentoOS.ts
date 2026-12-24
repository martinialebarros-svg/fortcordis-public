"use client";

import type { Dispatch, MutableRefObject, SetStateAction } from "react";
import api from "@/lib/axios";
import { extractApiErrorMessageSync } from "@/lib/api-error";
import { normalizarCodigoFormaPagamento, type FormaPagamentoConfig } from "@/lib/agenda-shared-actions";
import type { FinanceiroLoadOrigin } from "@/lib/financeiro-loading";
import type { OrdemServico, PagamentoRecebimentoItem } from "../tipos";
import {
  criarIdempotencyKeyWhatsApp,
  formatarValor,
  gerarPagamentoId,
  gerarRecebimentoId,
  hojeLocalISO,
  toMoneyInput,
  valorEmAbertoOS,
} from "../utilitarios";

// Formato dos resumos de pagamento que a pagina calcula (useMemo).
interface LinhaResumoPagamento {
  forma: FormaPagamentoConfig | undefined;
  valor: number;
  taxa: number;
  liquido: number;
  id: string;
  forma_codigo: string;
}

interface ResumoPagamentoLote {
  linhas: LinhaResumoPagamento[];
  totalBruto: number;
  totalTaxa: number;
  totalLiquido: number;
  totalCoberto: number;
  valorOS: number;
  excedente: number;
  faltante: number;
}

interface ResumoPagamentoOS extends ResumoPagamentoLote {
  limiteCredito: number;
  creditoSolicitado: number;
  creditoUtilizado: number;
}

export interface UseRecebimentoOSParams {
  ordensServico: OrdemServico[];
  validarSelecao: (ids: number[], status: string, opcoes?: { snapshots?: OrdemServico[]; emLote?: boolean }) => Promise<boolean>;
  setErroSelecao: Dispatch<SetStateAction<string>>;
  carregarDados: (origem?: FinanceiroLoadOrigin) => Promise<void>;
  recarregarOSComGrupoAberto: () => Promise<void>;
  obterFormaPagamentoPadraoCodigo: () => string;
  modalReceberOS: OrdemServico | null;
  setModalReceberOS: Dispatch<SetStateAction<OrdemServico | null>>;
  setPagamentosRecebimentoOS: Dispatch<SetStateAction<PagamentoRecebimentoItem[]>>;
  dataRecebimentoOS: string;
  setDataRecebimentoOS: Dispatch<SetStateAction<string>>;
  destinoCreditoExcedenteOS: "cliente" | "clinica" | "nenhum";
  setDestinoCreditoExcedenteOS: Dispatch<SetStateAction<"cliente" | "clinica" | "nenhum">>;
  setSaldoCreditoClienteOS: Dispatch<SetStateAction<number>>;
  setCarregandoSaldoCreditoClienteOS: Dispatch<SetStateAction<boolean>>;
  setErroSaldoCreditoClienteOS: Dispatch<SetStateAction<string>>;
  setUsarCreditoClienteOS: Dispatch<SetStateAction<boolean>>;
  setValorCreditoUtilizadoOS: Dispatch<SetStateAction<string>>;
  enviarReciboPdfWhatsAppAposRecebimento: boolean;
  setEnviarReciboPdfWhatsAppAposRecebimento: Dispatch<SetStateAction<boolean>>;
  resumoPagamentoOS: ResumoPagamentoOS;
  setModalReceberLoteOS: Dispatch<SetStateAction<OrdemServico[] | null>>;
  ordensRecebimentoLote: OrdemServico[];
  resumoPagamentoLoteOS: ResumoPagamentoLote;
  permiteReciboWhatsAppLote: boolean;
  setErroRecebimentoLoteOS: Dispatch<SetStateAction<string>>;
  loteExigeRevisao: boolean;
  setLoteExigeRevisao: Dispatch<SetStateAction<boolean>>;
  setOsSelecionadasBaixa: Dispatch<SetStateAction<number[]>>;
  setRecebendoLoteOS: Dispatch<SetStateAction<boolean>>;
  recebendoLoteOSRef: MutableRefObject<boolean>;
  modalDesfazerRecebimentoOS: OrdemServico | null;
  setModalDesfazerRecebimentoOS: Dispatch<SetStateAction<OrdemServico | null>>;
  setDesfazendoRecebimentoOS: Dispatch<SetStateAction<boolean>>;
  desfazendoRecebimentoOSRef: MutableRefObject<boolean>;
  setErroDesfazerRecebimentoOS: Dispatch<SetStateAction<string>>;
  setMensagemDesfazerRecebimentoOS: Dispatch<SetStateAction<string>>;
}

// Recebimento de OS: abrir o recebimento de uma OS ou de um lote, editar as
// linhas de pagamento, confirmar o recebimento (individual ou em lote, com o
// envio opcional do recibo pelo WhatsApp oficial) e desfazer um recebimento.
// Antes ficava em page.tsx. O corpo de cada funcao e o mesmo de antes; o
// estado das janelas, os resumos de pagamento e a validacao da selecao
// continuam na pagina.
export function useRecebimentoOS({
  ordensServico,
  validarSelecao,
  setErroSelecao,
  carregarDados,
  recarregarOSComGrupoAberto,
  obterFormaPagamentoPadraoCodigo,
  modalReceberOS,
  setModalReceberOS,
  setPagamentosRecebimentoOS,
  dataRecebimentoOS,
  setDataRecebimentoOS,
  destinoCreditoExcedenteOS,
  setDestinoCreditoExcedenteOS,
  setSaldoCreditoClienteOS,
  setCarregandoSaldoCreditoClienteOS,
  setErroSaldoCreditoClienteOS,
  setUsarCreditoClienteOS,
  setValorCreditoUtilizadoOS,
  enviarReciboPdfWhatsAppAposRecebimento,
  setEnviarReciboPdfWhatsAppAposRecebimento,
  resumoPagamentoOS,
  setModalReceberLoteOS,
  ordensRecebimentoLote,
  resumoPagamentoLoteOS,
  permiteReciboWhatsAppLote,
  setErroRecebimentoLoteOS,
  loteExigeRevisao,
  setLoteExigeRevisao,
  setOsSelecionadasBaixa,
  setRecebendoLoteOS,
  recebendoLoteOSRef,
  modalDesfazerRecebimentoOS,
  setModalDesfazerRecebimentoOS,
  setDesfazendoRecebimentoOS,
  desfazendoRecebimentoOSRef,
  setErroDesfazerRecebimentoOS,
  setMensagemDesfazerRecebimentoOS,
}: UseRecebimentoOSParams) {
  const atualizarLinhaPagamentoOS = (id: string, campo: "forma_codigo" | "valor", valor: string) => {
    setPagamentosRecebimentoOS((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [campo]: valor } : item))
    );
  };

  const adicionarLinhaPagamentoOS = () => {
    const codigo = obterFormaPagamentoPadraoCodigo();
    setPagamentosRecebimentoOS((prev) => [
      ...prev,
      {
        id: gerarPagamentoId(),
        forma_codigo: codigo,
        valor: "0.00",
      },
    ]);
  };

  const removerLinhaPagamentoOS = (id: string) => {
    setPagamentosRecebimentoOS((prev) => {
      if (prev.length <= 1) return prev;
      return prev.filter((item) => item.id !== id);
    });
  };

  const handlePagarOS = (os: OrdemServico) => {
    setModalReceberOS(os);
    const codigo = obterFormaPagamentoPadraoCodigo();
    setPagamentosRecebimentoOS([
      {
        id: gerarPagamentoId(),
        forma_codigo: codigo,
        valor: toMoneyInput(valorEmAbertoOS(os)),
      },
    ]);
    setDataRecebimentoOS(hojeLocalISO());
    setDestinoCreditoExcedenteOS("cliente");
    setSaldoCreditoClienteOS(0);
    setCarregandoSaldoCreditoClienteOS(false);
    setErroSaldoCreditoClienteOS("");
    setUsarCreditoClienteOS(false);
    setValorCreditoUtilizadoOS("0.00");
    setEnviarReciboPdfWhatsAppAposRecebimento(false);
  };

  const abrirRecebimentoLoteOS = async (ids: number[]) => {
    const idsPendentes = Array.from(new Set(ids));
    if (idsPendentes.length === 0) {
      alert("Selecione ao menos uma OS pendente para receber em lote.");
      return;
    }
    if (idsPendentes.length > 200) {
      setErroSelecao("Selecione no maximo 200 OS por recebimento em lote.");
      return;
    }
    if (!(await validarSelecao(idsPendentes, "Pendente", { emLote: true }))) return;

    const total = idsPendentes.reduce((acc, id) => {
      const os = ordensServico.find((item) => item.id === id);
      return acc + (os ? valorEmAbertoOS(os) : 0);
    }, 0);

    setModalReceberLoteOS(idsPendentes.map((id) => ({ ...ordensServico.find((os) => os.id === id)! })));
    setErroRecebimentoLoteOS("");
    setLoteExigeRevisao(false);
    setPagamentosRecebimentoOS([
      {
        id: gerarPagamentoId(),
        forma_codigo: obterFormaPagamentoPadraoCodigo(),
        valor: toMoneyInput(total),
      },
    ]);
    setDataRecebimentoOS(hojeLocalISO());
    setDestinoCreditoExcedenteOS("cliente");
    setUsarCreditoClienteOS(false);
    setValorCreditoUtilizadoOS("0.00");
    setEnviarReciboPdfWhatsAppAposRecebimento(false);
  };

  const confirmarRecebimentoOS = async () => {
    if (modalReceberOS && !(await validarSelecao([modalReceberOS.id], "Pendente", { snapshots: [modalReceberOS] }))) return;
    if (!modalReceberOS) return;

    try {
      const pagamentosPayload = resumoPagamentoOS.linhas
        .filter((item) => item.valor > 0)
        .map((item) => ({
          forma_pagamento: normalizarCodigoFormaPagamento(item.forma_codigo),
          forma_pagamento_config_id: item.forma?.id ?? undefined,
          valor: Number(item.valor.toFixed(2)),
        }));
      const creditoUtilizado = Number(resumoPagamentoOS.creditoUtilizado || 0);
      if (pagamentosPayload.length === 0 && creditoUtilizado <= 0) {
        alert("Informe ao menos um pagamento com valor maior que zero ou utilize credito disponivel.");
        return;
      }
      const response = await api.patch(`/ordens-servico/${modalReceberOS.id}/receber`, {
        pagamentos: pagamentosPayload,
        data_recebimento: dataRecebimentoOS || null,
        valor_final_esperado: Number(Number(modalReceberOS.valor_final || 0).toFixed(2)),
        saldo_em_aberto_esperado: valorEmAbertoOS(modalReceberOS).toFixed(2),
        idempotency_key: gerarRecebimentoId(),
        valor_credito_utilizado: Number(creditoUtilizado.toFixed(2)),
        destino_credito_excedente: destinoCreditoExcedenteOS,
      });
      const baixaParcial = Boolean(response.data?.baixa_parcial);

      let avisoRecibo = "";
      if (enviarReciboPdfWhatsAppAposRecebimento && !baixaParcial) {
        try {
          await api.post(`/ordens-servico/${modalReceberOS.id}/whatsapp/recibo-pdf`, {
            idempotency_key: criarIdempotencyKeyWhatsApp("recibo-pdf", modalReceberOS.id),
          });
        } catch (error: any) {
          avisoRecibo =
            error.response?.data?.detail ||
            "O recebimento foi registrado, mas nao foi possivel enviar o recibo PDF pelo WhatsApp.";
        }
      }

      setModalReceberOS(null);
      setPagamentosRecebimentoOS([]);
      setSaldoCreditoClienteOS(0);
      setCarregandoSaldoCreditoClienteOS(false);
      setErroSaldoCreditoClienteOS("");
      setUsarCreditoClienteOS(false);
      setValorCreditoUtilizadoOS("0.00");
      setEnviarReciboPdfWhatsAppAposRecebimento(false);
      alert(
        baixaParcial
          ? `Baixa parcial registrada. Saldo em aberto: ${formatarValor(Number(response.data?.saldo_em_aberto || 0))}.`
          : avisoRecibo
          ? `Recebimento registrado com sucesso.\n\nAviso do WhatsApp: ${avisoRecibo}`
          : enviarReciboPdfWhatsAppAposRecebimento
            ? "Recebimento registrado e recibo PDF enviado pelo WhatsApp!"
            : "Recebimento registrado com sucesso!"
      );
      carregarDados();
    } catch (error: any) {
      console.error("Erro ao pagar OS:", error);
      if (error?.response?.status === 409) {
        setModalReceberOS(null);
        setPagamentosRecebimentoOS([]);
        setOsSelecionadasBaixa([]);
        setUsarCreditoClienteOS(false);
        setValorCreditoUtilizadoOS("0.00");
        setEnviarReciboPdfWhatsAppAposRecebimento(false);
        await recarregarOSComGrupoAberto();
        alert("O valor ou o estado da OS mudou. Nenhum recebimento foi registrado. Reabra a OS e confira o valor antes de tentar novamente.");
        return;
      }
      alert("Erro ao processar pagamento: " + (error.response?.data?.detail || error.message));
    }
  };

  const confirmarRecebimentoLoteOS = async () => {
    if (recebendoLoteOSRef.current || loteExigeRevisao || ordensRecebimentoLote.length === 0) return;

    const pagamentosPayload = resumoPagamentoLoteOS.linhas
      .filter((item) => item.valor > 0)
      .map((item) => ({
        forma_pagamento: normalizarCodigoFormaPagamento(item.forma_codigo),
        forma_pagamento_config_id: item.forma?.id ?? undefined,
        valor: Number(item.valor.toFixed(2)),
      }));
    if (pagamentosPayload.length === 0) {
      setErroRecebimentoLoteOS("Informe ao menos um pagamento com valor maior que zero.");
      return;
    }
    if (pagamentosPayload.length > 20) {
      setErroRecebimentoLoteOS("Informe no maximo 20 pagamentos por recebimento em lote.");
      return;
    }
    if (resumoPagamentoLoteOS.excedente > 0) {
      setErroRecebimentoLoteOS("O valor informado nao pode exceder o saldo das OS selecionadas.");
      return;
    }

    const idsSelecionadas = ordensRecebimentoLote.map((os) => os.id);
    const orientarRevisao = "Confira a lista atualizada, feche este painel e selecione novamente as OS antes de outra tentativa.";
    const enviarReciboLote = enviarReciboPdfWhatsAppAposRecebimento && permiteReciboWhatsAppLote;
    const atualizarListaAposLote = async () => {
      try {
        await recarregarOSComGrupoAberto();
      } catch {
        const mensagem = "Nao foi possivel atualizar a lista. Recarregue as ordens antes de continuar.";
        setErroSelecao(mensagem);
        setErroRecebimentoLoteOS((atual) => atual ? `${atual} ${mensagem}` : atual);
      }
    };
    recebendoLoteOSRef.current = true;
    setRecebendoLoteOS(true);
    setErroRecebimentoLoteOS("");
    try {
      let idsRecebidas: number[];
      let baixaParcial = false;
      let saldoEmAberto = 0;
      try {
        const response = await api.patch<{
          os_ids: number[];
          os_ids_pagas: number[];
          os_ids_parciais: number[];
          baixa_parcial: boolean;
          valor_recebido: number;
          saldo_em_aberto: number;
          mensagem: string;
        }>("/ordens-servico/receber-lote", {
          ordens: ordensRecebimentoLote.map((os) => ({
            os_id: os.id,
            valor_final_esperado: Number(os.valor_final).toFixed(2),
            saldo_em_aberto_esperado: valorEmAbertoOS(os).toFixed(2),
          })),
          pagamentos: pagamentosPayload,
          data_recebimento: dataRecebimentoOS || null,
          idempotency_key: gerarRecebimentoId(),
        });
        idsRecebidas = response.data?.os_ids;
        baixaParcial = Boolean(response.data?.baixa_parcial);
        saldoEmAberto = Number(response.data?.saldo_em_aberto || 0);
        const respostaCoerente = Array.isArray(idsRecebidas)
          && idsRecebidas.length > 0
          && new Set(idsRecebidas).size === idsRecebidas.length
          && idsRecebidas.every((id) => idsSelecionadas.includes(id))
          && (baixaParcial || idsRecebidas.length === idsSelecionadas.length);
        if (!respostaCoerente) {
          setLoteExigeRevisao(true);
          setErroRecebimentoLoteOS(`Nao foi possivel confirmar o recebimento de todas as OS ou o rateio parcial. O recibo nao foi solicitado. ${orientarRevisao}`);
          await atualizarListaAposLote();
          return;
        }
      } catch (error: any) {
        const status = error?.response?.status;
        const detalhe = error?.response?.data?.detail;
        setLoteExigeRevisao(true);
        if (status === 409) {
          setErroRecebimentoLoteOS(`Uma OS mudou desde a conferencia. Nenhuma baixa deste lote foi registrada por esta operacao. ${orientarRevisao}`);
        } else if (status >= 400 && status < 500) {
          setErroRecebimentoLoteOS(`${typeof detalhe === "string" ? detalhe : "O recebimento do lote foi recusado."} ${orientarRevisao}`);
        } else {
          setErroRecebimentoLoteOS(`Nao foi possivel confirmar o resultado do recebimento. O lote pode ter sido registrado. O recibo nao foi solicitado. ${orientarRevisao}`);
        }
        await atualizarListaAposLote();
        return;
      }

      let avisoRecibo = "";
      if (enviarReciboLote && !baixaParcial) {
        try {
          if (idsRecebidas.length === 1) {
            await api.post(`/ordens-servico/${idsRecebidas[0]}/whatsapp/recibo-pdf`, {
              idempotency_key: criarIdempotencyKeyWhatsApp("recibo-pdf", idsRecebidas[0]),
            });
          } else {
            await api.post("/ordens-servico/whatsapp/recibos-pdf", {
              os_ids: idsRecebidas,
              idempotency_key: criarIdempotencyKeyWhatsApp("recibo-pdf-lote", idsRecebidas[0]),
            });
          }
        } catch (error: any) {
          avisoRecibo =
            error.response?.data?.detail ||
            "As baixas foram registradas, mas nao foi possivel confirmar o envio do recibo PDF pelo WhatsApp.";
        }
      }

      setModalReceberLoteOS(null);
      setPagamentosRecebimentoOS([]);
      setOsSelecionadasBaixa([]);
      setEnviarReciboPdfWhatsAppAposRecebimento(false);
      await atualizarListaAposLote();
      alert(baixaParcial
        ? `Baixa parcial de ${formatarValor(resumoPagamentoLoteOS.totalBruto)} registrada. Saldo restante: ${formatarValor(saldoEmAberto)}.`
        : avisoRecibo
        ? `Baixa em lote registrada com sucesso.\n\nAviso do WhatsApp: ${avisoRecibo}`
        : enviarReciboLote
          ? "Baixa em lote registrada e recibo PDF consolidado enviado pelo WhatsApp!"
          : "Baixa em lote registrada com sucesso!");
    } finally {
      recebendoLoteOSRef.current = false;
      setRecebendoLoteOS(false);
    }
  };

  const abrirDesfazerRecebimentoOS = (os: OrdemServico) => {
    if (desfazendoRecebimentoOSRef.current) return;
    setErroDesfazerRecebimentoOS("");
    setMensagemDesfazerRecebimentoOS("");
    setModalDesfazerRecebimentoOS(os);
  };

  const fecharDesfazerRecebimentoOS = () => {
    if (desfazendoRecebimentoOSRef.current) return;
    setModalDesfazerRecebimentoOS(null);
    setErroDesfazerRecebimentoOS("");
  };

  const confirmarDesfazerRecebimentoOS = async () => {
    const os = modalDesfazerRecebimentoOS;
    if (!os || desfazendoRecebimentoOSRef.current) return;
    desfazendoRecebimentoOSRef.current = true;
    setDesfazendoRecebimentoOS(true);
    setErroDesfazerRecebimentoOS("");
    try {
      await api.patch(`/ordens-servico/${os.id}/desfazer-recebimento`);
    } catch (error: unknown) {
      console.error("Erro ao desfazer recebimento:", error);
      const detalhe = extractApiErrorMessageSync(error, "Não foi possível confirmar a reversão.");
      setErroDesfazerRecebimentoOS(`${detalhe} Confira o estado da OS antes de tentar novamente.`);
      return;
    } finally {
      desfazendoRecebimentoOSRef.current = false;
      setDesfazendoRecebimentoOS(false);
    }
    setModalDesfazerRecebimentoOS(null);
    setMensagemDesfazerRecebimentoOS(`Recebimento da OS ${os.numero_os} desfeito com sucesso.`);
    void carregarDados();
  };

  return {
    atualizarLinhaPagamentoOS,
    adicionarLinhaPagamentoOS,
    removerLinhaPagamentoOS,
    handlePagarOS,
    abrirRecebimentoLoteOS,
    confirmarRecebimentoOS,
    confirmarRecebimentoLoteOS,
    abrirDesfazerRecebimentoOS,
    fecharDesfazerRecebimentoOS,
    confirmarDesfazerRecebimentoOS,
  };
}
