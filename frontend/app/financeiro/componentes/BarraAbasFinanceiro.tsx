"use client";

import type { Dispatch, SetStateAction } from "react";
import { FileText, MessageCircle, Receipt } from "lucide-react";
import type { FinanceiroActiveTab } from "@/lib/financeiro-loading";

export interface BarraAbasFinanceiroProps {
  setAbaAtiva: Dispatch<SetStateAction<FinanceiroActiveTab>>;
  abaAtiva: FinanceiroActiveTab;
  transacoesCarregadas: boolean;
  transacoesDesatualizadas: boolean;
  totalTransacoes: number;
  ordensCarregadas: boolean;
  totalGrupos: number;
  ordensDesatualizadas: boolean;
  totalOrdens: number;
}

export default function BarraAbasFinanceiro({
  setAbaAtiva,
  abaAtiva,
  transacoesCarregadas,
  transacoesDesatualizadas,
  totalTransacoes,
  ordensCarregadas,
  totalGrupos,
  ordensDesatualizadas,
  totalOrdens,
}: BarraAbasFinanceiroProps) {
  return (
    <div className="fc-finance-tabs" role="tablist" aria-label="Área financeira">
      <button
        onClick={() => setAbaAtiva("transacoes")}
        className={`fc-finance-tab ${abaAtiva === "transacoes" ? "fc-finance-tab-active" : ""}`}
        role="tab"
        aria-selected={abaAtiva === "transacoes"}
      >
        <Receipt className="w-4 h-4" />
        Transacoes
        <span className="fc-finance-tab-count">
          {transacoesCarregadas && !transacoesDesatualizadas ? totalTransacoes : "—"}
        </span>
      </button>
      <button
        onClick={() => setAbaAtiva("cobrancas")}
        className={`fc-finance-tab ${abaAtiva === "cobrancas" ? "fc-finance-tab-active" : ""}`}
        role="tab"
        aria-selected={abaAtiva === "cobrancas"}
      >
        <MessageCircle className="w-4 h-4" />
        Cobrancas
        <span className="fc-finance-tab-count fc-finance-tab-count-amber">
          {ordensCarregadas ? `${totalGrupos} destinatario(s)` : "—"}
        </span>
      </button>
      <button
        onClick={() => setAbaAtiva("ordens")}
        className={`fc-finance-tab ${abaAtiva === "ordens" ? "fc-finance-tab-active" : ""}`}
        role="tab"
        aria-selected={abaAtiva === "ordens"}
      >
        <FileText className="w-4 h-4" />
        Ordens de Servico
        <span className="fc-finance-tab-count fc-finance-tab-count-amber">
          {ordensCarregadas && !ordensDesatualizadas ? totalOrdens : "—"}
        </span>
      </button>
    </div>
  );
}
