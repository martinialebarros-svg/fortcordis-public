"use client";

import type { Dispatch, SetStateAction } from "react";

export interface SeletorPeriodoFinanceiroProps {
  setPeriodo: Dispatch<SetStateAction<string>>;
  periodo: string;
}

export default function SeletorPeriodoFinanceiro({
  setPeriodo,
  periodo,
}: SeletorPeriodoFinanceiroProps) {
  return (
    <div className="fc-finance-periods" aria-label="Período do resumo">
      {['dia', 'semana', 'mes', 'ano'].map((p) => (
        <button
          key={p}
          onClick={() => setPeriodo(p)}
          className={`fc-finance-period ${periodo === p ? "fc-finance-period-active" : ""}`}
        >
          {p === 'mes' ? 'Mes' : p}
        </button>
      ))}
    </div>
  );
}
