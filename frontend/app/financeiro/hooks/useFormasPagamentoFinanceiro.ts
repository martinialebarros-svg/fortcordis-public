"use client";

import api from "@/lib/axios";
import { normalizarCodigoFormaPagamento, type FormaPagamentoConfig } from "@/lib/agenda-shared-actions";
import type { FinanceiroLoadOrigin } from "@/lib/financeiro-loading";
import type { BandeiraCartaoOption } from "../tipos";

export interface UseFormasPagamentoFinanceiroParams {
  carregarDados: (origem?: FinanceiroLoadOrigin) => Promise<void>;
  bandeirasCartao: BandeiraCartaoOption[];
}

// Meios de pagamento: cadastrar bandeira e forma de pagamento, desativar uma
// forma e editar as taxas. Antes ficava em page.tsx. O corpo de cada funcao e
// o mesmo de antes; a lista de bandeiras e a recarga continuam na pagina.
export function useFormasPagamentoFinanceiro({
  carregarDados,
  bandeirasCartao,
}: UseFormasPagamentoFinanceiroParams) {
  const cadastrarBandeiraRapido = async () => {
    const nome = window.prompt("Nome da bandeira (ex.: Visa):");
    if (!nome) return;
    const codigoSugerido = normalizarCodigoFormaPagamento(nome);
    const codigo = window.prompt("Codigo da bandeira:", codigoSugerido);
    if (!codigo) return;
    try {
      await api.post("/financeiro/bandeiras-cartao", {
        nome: nome.trim(),
        codigo: normalizarCodigoFormaPagamento(codigo),
        ativo: true,
      });
      alert("Bandeira cadastrada com sucesso.");
      await carregarDados();
    } catch (error: any) {
      console.error("Erro ao cadastrar bandeira:", error);
      alert("Nao foi possivel cadastrar bandeira: " + (error.response?.data?.detail || error.message));
    }
  };

  const cadastrarFormaPagamentoRapido = async () => {
    const nome = window.prompt("Nome da forma de pagamento (ex.: Cartao credito - TON):");
    if (!nome) return;
    const codigoSugerido = normalizarCodigoFormaPagamento(nome);
    const codigo = window.prompt("Codigo unico da forma de pagamento:", codigoSugerido);
    if (!codigo) return;
    const tipo = window
      .prompt("Tipo (dinheiro, pix, cartao_credito, cartao_debito, boleto, transferencia, credito, outro):", "pix")
      ?.trim();
    if (!tipo) return;
    const adquirente = window.prompt("Adquirente/maquininha (opcional):", "") || "";
    const taxaPercentualStr = window.prompt("Taxa percentual (ex.: 4.99):", "0") || "0";
    const taxaFixaStr = window.prompt("Taxa fixa em R$ (ex.: 0.40):", "0") || "0";
    const ordemStr = window.prompt("Ordem de exibicao (numero):", "0") || "0";

    const bandeirasTexto = bandeirasCartao.map((b) => `${b.id}=${b.nome}`).join(" | ");
    const bandeiraIdStr = window.prompt(
      bandeirasTexto
        ? `ID da bandeira (opcional). Disponiveis: ${bandeirasTexto}`
        : "ID da bandeira (opcional):",
      ""
    );
    const bandeiraId = bandeiraIdStr ? Number(bandeiraIdStr) : null;

    try {
      await api.post("/financeiro/formas-pagamento", {
        nome: nome.trim(),
        codigo: normalizarCodigoFormaPagamento(codigo),
        tipo: normalizarCodigoFormaPagamento(tipo),
        adquirente: adquirente.trim() || null,
        bandeira_id: Number.isFinite(bandeiraId as number) && (bandeiraId as number) > 0 ? Number(bandeiraId) : null,
        taxa_percentual: Number.parseFloat(taxaPercentualStr.replace(",", ".")) || 0,
        taxa_fixa: Number.parseFloat(taxaFixaStr.replace(",", ".")) || 0,
        ordem_exibicao: Number.parseInt(ordemStr, 10) || 0,
        ativo: true,
      });
      alert("Forma de pagamento cadastrada com sucesso.");
      await carregarDados();
    } catch (error: any) {
      console.error("Erro ao cadastrar forma de pagamento:", error);
      alert("Nao foi possivel cadastrar forma: " + (error.response?.data?.detail || error.message));
    }
  };

  const desativarFormaPagamento = async (formaId?: number) => {
    if (!formaId) return;
    if (!confirm("Desativar esta forma de pagamento?")) return;
    try {
      await api.delete(`/financeiro/formas-pagamento/${formaId}`);
      await carregarDados();
    } catch (error: any) {
      console.error("Erro ao desativar forma de pagamento:", error);
      alert("Nao foi possivel desativar: " + (error.response?.data?.detail || error.message));
    }
  };

  const editarTaxasFormaPagamento = async (forma: FormaPagamentoConfig) => {
    if (!forma.id) return;
    const taxaPercentualAtual = Number(forma.taxa_percentual || 0).toFixed(2);
    const taxaPercentualStr = window.prompt(
      `Taxa percentual (%) para "${forma.nome}":`,
      taxaPercentualAtual
    );
    if (taxaPercentualStr === null) return;

    const taxaFixaAtual = Number(forma.taxa_fixa || 0).toFixed(2);
    const taxaFixaStr = window.prompt(
      `Taxa fixa (R$) para "${forma.nome}":`,
      taxaFixaAtual
    );
    if (taxaFixaStr === null) return;

    const taxaPercentual = Number.parseFloat(String(taxaPercentualStr).replace(",", "."));
    const taxaFixa = Number.parseFloat(String(taxaFixaStr).replace(",", "."));
    if (!Number.isFinite(taxaPercentual) || taxaPercentual < 0) {
      alert("Taxa percentual invalida.");
      return;
    }
    if (!Number.isFinite(taxaFixa) || taxaFixa < 0) {
      alert("Taxa fixa invalida.");
      return;
    }

    try {
      await api.put(`/financeiro/formas-pagamento/${forma.id}`, {
        taxa_percentual: Number(taxaPercentual.toFixed(4)),
        taxa_fixa: Number(taxaFixa.toFixed(2)),
      });
      await carregarDados();
      alert("Taxas atualizadas com sucesso.");
    } catch (error: any) {
      console.error("Erro ao atualizar taxas da forma de pagamento:", error);
      alert("Nao foi possivel atualizar as taxas: " + (error.response?.data?.detail || error.message));
    }
  };

  return {
    cadastrarBandeiraRapido,
    cadastrarFormaPagamentoRapido,
    desativarFormaPagamento,
    editarTaxasFormaPagamento,
  };
}
