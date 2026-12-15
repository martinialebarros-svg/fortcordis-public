"use client";

import { DollarSign, Plus } from "lucide-react";

export interface CabecalhoFinanceiroProps {
  handleNova: () => void;
}

export default function CabecalhoFinanceiro({
  handleNova,
}: CabecalhoFinanceiroProps) {
  return (
    <header className="fc-finance-header">
      <div>
        <span className="fc-finance-kicker">
          <DollarSign className="h-4 w-4" />
          Gestão financeira
        </span>
        <h1>Central financeira</h1>
        <p>Movimentações, recebimentos e ordens de serviço em uma visão comparável.</p>
      </div>
      <div>
        <button 
          onClick={handleNova}
          className="fc-finance-primary"
        >
          <Plus className="w-4 h-4" />
          Nova Transacao
        </button>
      </div>
    </header>
  );
}
