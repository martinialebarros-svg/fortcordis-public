"use client";

// Resumo financeiro do período, visto só pelo admin na visão em lista.
// Antes ficava dentro de app/agenda/page.tsx; o texto do bloco e o mesmo.

import { DollarSign } from "lucide-react";
import type { ResumoFinanceiroAgenda, ModoVisualizacao } from "../tipos";

export type ResumoFinanceiroAdminProps = {
  isAdmin: boolean;
  modoVisualizacao: ModoVisualizacao;
  resumoPeriodoEhDia: boolean;
  carregandoResumoFinanceiro: boolean;
  erroResumoFinanceiro: boolean;
  formatarMoedaBRL: (valor: number) => string;
  resumoFinanceiro: ResumoFinanceiroAgenda | null;
  dataResumoFinanceiroLabel: string;
};

export default function ResumoFinanceiroAdmin({
  isAdmin,
  modoVisualizacao,
  resumoPeriodoEhDia,
  carregandoResumoFinanceiro,
  erroResumoFinanceiro,
  formatarMoedaBRL,
  resumoFinanceiro,
  dataResumoFinanceiroLabel,
}: ResumoFinanceiroAdminProps) {
  return (
    <>
      {isAdmin && modoVisualizacao === "lista" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <div className="fc-agenda-finance-card fc-agenda-finance-card-vital">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">
                  {resumoPeriodoEhDia ? "Realizado no dia" : "Realizado no período"}
                </p>
                <p className="text-2xl font-bold text-emerald-600">
                  {carregandoResumoFinanceiro
                    ? "Carregando..."
                    : erroResumoFinanceiro
                      ? "Indisponivel"
                    : formatarMoedaBRL(resumoFinanceiro?.valor_realizado || 0)}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  {erroResumoFinanceiro
                    ? `Nao foi possivel carregar o resumo de ${dataResumoFinanceiroLabel}`
                    : `${resumoFinanceiro?.qtd_realizados || 0} atendimento(s) realizado(s) em ${dataResumoFinanceiroLabel}`}
                </p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <DollarSign className="w-5 h-5" />
              </div>
            </div>
          </div>

          <div className="fc-agenda-finance-card fc-agenda-finance-card-sky">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">
                  {resumoPeriodoEhDia ? "Previsao do agendado" : "Previsao do agendado no período"}
                </p>
                <p className="text-2xl font-bold text-blue-600">
                  {carregandoResumoFinanceiro
                    ? "Carregando..."
                    : erroResumoFinanceiro
                      ? "Indisponivel"
                    : formatarMoedaBRL(resumoFinanceiro?.valor_agendado || 0)}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  {erroResumoFinanceiro
                    ? `Nao foi possivel carregar o resumo de ${dataResumoFinanceiroLabel}`
                    : `${resumoFinanceiro?.qtd_agendados || 0} atendimento(s) agendado(s) em ${dataResumoFinanceiroLabel}`}
                </p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                <DollarSign className="w-5 h-5" />
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
