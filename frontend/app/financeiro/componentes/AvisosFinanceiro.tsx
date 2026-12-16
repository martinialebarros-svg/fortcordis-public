"use client";

import type { FinanceiroLoadOrigin } from "@/lib/financeiro-loading";

export interface AvisosFinanceiroProps {
  mensagemAjusteOS: string;
  mensagemDesfazerRecebimentoOS: string;
  falhasCarregamento: string[];
  carregarDados: (origem?: FinanceiroLoadOrigin) => Promise<void>;
}

export default function AvisosFinanceiro({
  mensagemAjusteOS,
  mensagemDesfazerRecebimentoOS,
  falhasCarregamento,
  carregarDados,
}: AvisosFinanceiroProps) {
  return (
    <>
      {mensagemAjusteOS && (
        <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {mensagemAjusteOS}
        </div>
      )}

      {mensagemDesfazerRecebimentoOS && (
        <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {mensagemDesfazerRecebimentoOS}
        </div>
      )}

      {falhasCarregamento.length > 0 && (
        <div
          role="alert"
          aria-live="polite"
          className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-semibold">Algumas informacoes nao carregaram.</p>
              <p className="mt-1">
                Secoes indisponiveis: {falhasCarregamento.join(", ")}. Os demais dados podem continuar sendo usados.
              </p>
            </div>
            <button type="button" onClick={() => void carregarDados()} className="fc-finance-secondary shrink-0">
              Tentar novamente
            </button>
          </div>
        </div>
      )}
    </>
  );
}
