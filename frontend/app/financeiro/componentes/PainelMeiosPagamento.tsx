"use client";

import { formatarValor } from "../utilitarios";
import type { FormaPagamentoConfig } from "@/lib/agenda-shared-actions";
import type { BandeiraCartaoOption } from "../tipos";

export interface PainelMeiosPagamentoProps {
  cadastrarBandeiraRapido: () => Promise<void>;
  cadastrarFormaPagamentoRapido: () => Promise<void>;
  formasPagamentoDisponiveis: FormaPagamentoConfig[];
  bandeirasCartao: BandeiraCartaoOption[];
  editarTaxasFormaPagamento: (forma: FormaPagamentoConfig) => Promise<void>;
  desativarFormaPagamento: (formaId?: number | undefined) => Promise<void>;
}

export default function PainelMeiosPagamento({
  cadastrarBandeiraRapido,
  cadastrarFormaPagamentoRapido,
  formasPagamentoDisponiveis,
  bandeirasCartao,
  editarTaxasFormaPagamento,
  desativarFormaPagamento,
}: PainelMeiosPagamentoProps) {
  return (
    <div className="fc-finance-panel">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-gray-900">Cadastro de meios de pagamento</h2>
          <p className="text-xs text-gray-500">
            Cadastre bandeiras e formas com taxa para uso no recebimento da OS.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={cadastrarBandeiraRapido}
            className="fc-finance-secondary"
          >
            Nova bandeira
          </button>
          <button
            onClick={cadastrarFormaPagamentoRapido}
            className="fc-finance-primary"
          >
            Nova forma
          </button>
        </div>
      </div>
      <div className="mt-3 overflow-x-auto">
        <table className="fc-finance-table">
          <thead className="bg-gray-50 text-gray-600">
            <tr>
              <th className="text-left px-3 py-2">Forma</th>
              <th className="text-left px-3 py-2">Tipo</th>
              <th className="text-left px-3 py-2">Adquirente</th>
              <th className="text-right px-3 py-2">Taxa %</th>
              <th className="text-right px-3 py-2">Taxa fixa</th>
              <th className="text-left px-3 py-2">Bandeira</th>
              <th className="text-right px-3 py-2">Acao</th>
            </tr>
          </thead>
          <tbody>
            {formasPagamentoDisponiveis.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-3 py-4 text-center text-gray-500">
                  Nenhuma forma de pagamento cadastrada.
                </td>
              </tr>
            ) : (
              formasPagamentoDisponiveis.map((forma) => {
                const bandeira = bandeirasCartao.find((b) => b.id === forma.bandeira_id);
                return (
                  <tr key={`${forma.id ?? forma.codigo}`} className="border-t">
                    <td className="px-3 py-2">{forma.nome}</td>
                    <td className="px-3 py-2">{forma.tipo || "-"}</td>
                    <td className="px-3 py-2">{forma.adquirente || "-"}</td>
                    <td className="px-3 py-2 text-right">{Number(forma.taxa_percentual || 0).toFixed(2)}%</td>
                    <td className="px-3 py-2 text-right">{formatarValor(Number(forma.taxa_fixa || 0))}</td>
                    <td className="px-3 py-2">{forma.bandeira_nome || bandeira?.nome || "-"}</td>
                    <td className="px-3 py-2 text-right">
                      {forma.id ? (
                        <div className="flex justify-end gap-3">
                          <button
                            onClick={() => editarTaxasFormaPagamento(forma)}
                            className="text-blue-600 hover:text-blue-700"
                          >
                            Editar taxas
                          </button>
                          <button
                            onClick={() => desativarFormaPagamento(forma.id)}
                            className="text-red-600 hover:text-red-700"
                          >
                            Desativar
                          </button>
                        </div>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
