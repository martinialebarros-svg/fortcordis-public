"use client";

import { formatarValor } from "../utilitarios";
import { DollarSign, FileText, Receipt, TrendingDown, TrendingUp } from "lucide-react";
import type { Resumo } from "../tipos";

export interface CardsResumoFinanceiroProps {
  resumo: Resumo;
  ordensCarregadas: boolean;
  ordensDesatualizadas: boolean;
  valorPendenteOS: number;
  resumoOrdens: { pendentes: number; valor_pendente: number; };
}

export default function CardsResumoFinanceiro({
  resumo,
  ordensCarregadas,
  ordensDesatualizadas,
  valorPendenteOS,
  resumoOrdens,
}: CardsResumoFinanceiroProps) {
  return (
    <div className="fc-finance-metrics">
      <div className="fc-finance-metric fc-finance-metric-income">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-500">Entradas</p>
            <p className="text-2xl font-bold text-green-600">{formatarValor(resumo.entradas)}</p>
          </div>
          <div className="w-12 h-12 bg-green-50 rounded-lg flex items-center justify-center">
            <TrendingUp className="w-6 h-6 text-green-600" />
          </div>
        </div>
        {resumo.pendente_entrada > 0 && (
          <p className="text-xs text-yellow-600 mt-2">
            + {formatarValor(resumo.pendente_entrada)} pendente
          </p>
        )}
      </div>

      <div className="fc-finance-metric fc-finance-metric-expense">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-500">Saidas</p>
            <p className="text-2xl font-bold text-red-600">{formatarValor(resumo.saidas)}</p>
          </div>
          <div className="w-12 h-12 bg-red-50 rounded-lg flex items-center justify-center">
            <TrendingDown className="w-6 h-6 text-red-600" />
          </div>
        </div>
        {resumo.pendente_saida > 0 && (
          <p className="text-xs text-yellow-600 mt-2">
            + {formatarValor(resumo.pendente_saida)} pendente
          </p>
        )}
      </div>

      <div className="fc-finance-metric fc-finance-metric-balance">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-500">Saldo</p>
            <p className={`text-2xl font-bold ${resumo.saldo >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {formatarValor(resumo.saldo)}
            </p>
          </div>
          <div className="w-12 h-12 bg-blue-50 rounded-lg flex items-center justify-center">
            <DollarSign className="w-6 h-6 text-blue-600" />
          </div>
        </div>
      </div>

      <div className="fc-finance-metric fc-finance-metric-pending">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-500">OS Pendentes</p>
            <p className="text-2xl font-bold text-yellow-600">
              {ordensCarregadas && !ordensDesatualizadas ? formatarValor(valorPendenteOS) : "—"}
            </p>
          </div>
          <div className="w-12 h-12 bg-yellow-50 rounded-lg flex items-center justify-center">
            <FileText className="w-6 h-6 text-yellow-600" />
          </div>
        </div>
        <p className="text-xs text-gray-500 mt-2">
          {ordensCarregadas
            ? `${resumoOrdens.pendentes} ordem(ns) pendente(s)`
            : "Disponivel ao abrir Cobrancas ou Ordens"}
        </p>
      </div>

      <div className="fc-finance-metric fc-finance-metric-fee">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-500">Taxas de pagamento</p>
            <p className="text-2xl font-bold text-amber-600">{formatarValor(resumo.taxas_pagamento || 0)}</p>
          </div>
          <div className="w-12 h-12 bg-amber-50 rounded-lg flex items-center justify-center">
            <Receipt className="w-6 h-6 text-amber-600" />
          </div>
        </div>
      </div>

      <div className="fc-finance-metric fc-finance-metric-credit">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-500">Creditos gerados</p>
            <p className="text-2xl font-bold text-cyan-600">{formatarValor(resumo.creditos_gerados || 0)}</p>
          </div>
          <div className="w-12 h-12 bg-cyan-50 rounded-lg flex items-center justify-center">
            <TrendingUp className="w-6 h-6 text-cyan-600" />
          </div>
        </div>
      </div>
    </div>
  );
}
