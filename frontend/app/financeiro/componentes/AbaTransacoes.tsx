"use client";

import { ArrowDownRight, ArrowUpRight, CheckCircle, DollarSign, Edit, Trash2 } from "lucide-react";
import { formatarData, formatarValor, getCategoriaNome, getStatusColor, getStatusIcon } from "../utilitarios";
import type { FinanceiroLoadOrigin } from "@/lib/financeiro-loading";
import type { Transacao } from "../tipos";

export interface AbaTransacoesProps {
  transacoesDesatualizadas: boolean;
  totalTransacoes: number;
  falhasCarregamento: string[];
  carregarDados: (origem?: FinanceiroLoadOrigin) => Promise<void>;
  loadingTransacoes: boolean;
  transacoesFiltradas: Transacao[];
  getFormaPagamentoNome: (forma: string) => string;
  handlePagar: (id: number) => Promise<void>;
  handleEditar: (transacao: Transacao) => void;
  handleExcluir: (id: number) => Promise<void>;
}

export default function AbaTransacoes({
  transacoesDesatualizadas,
  totalTransacoes,
  falhasCarregamento,
  carregarDados,
  loadingTransacoes,
  transacoesFiltradas,
  getFormaPagamentoNome,
  handlePagar,
  handleEditar,
  handleExcluir,
}: AbaTransacoesProps) {
  return (
    <div className="fc-finance-content">
      <div className="p-5 border-b flex justify-between items-center">
        <h2 className="text-lg font-semibold text-gray-900">
          Transacoes 
          <span className="text-sm font-normal text-gray-500 ml-2">
            ({transacoesDesatualizadas ? "—" : totalTransacoes})
          </span>
        </h2>
      </div>
      
      {falhasCarregamento.includes("Transacoes") ? (
        <div role="alert" className="p-8 text-center">
          <p>Nao foi possivel carregar as transacoes.</p>
          <button className="fc-finance-secondary" onClick={() => void carregarDados()}>Recarregar transacoes</button>
        </div>
      ) : loadingTransacoes || transacoesDesatualizadas ? (
        <div className="p-8 text-center text-gray-500">Carregando...</div>
      ) : transacoesFiltradas.length === 0 ? (
        <div className="p-12 text-center">
          <DollarSign className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">Nenhuma transacao encontrada</p>
        </div>
      ) : (
        <div className="divide-y">
          {transacoesFiltradas.map((t) => (
            <div key={t.id} className="p-4 hover:bg-gray-50">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                {/* Icon */}
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                  t.tipo === 'entrada' ? 'bg-green-100' : 'bg-red-100'
                }`}>
                  {t.tipo === 'entrada' ? (
                    <ArrowUpRight className="w-5 h-5 text-green-600" />
                  ) : (
                    <ArrowDownRight className="w-5 h-5 text-red-600" />
                  )}
                </div>
    
                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium text-gray-900">{t.descricao}</p>
                    <span className={`px-2 py-0.5 text-xs rounded-full ${getStatusColor(t.status)}`}>
                      {getStatusIcon(t.status)}
                      <span className="ml-1">{t.status}</span>
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-500 mt-1">
                    <span className="bg-gray-100 px-2 py-0.5 rounded text-xs">
                      {getCategoriaNome(t.categoria)}
                    </span>
                    {t.paciente_nome && <span>- {t.paciente_nome}</span>}
                    <span>- {formatarData(t.data_transacao)}</span>
                    <span>- {getFormaPagamentoNome(t.forma_pagamento)}</span>
                  </div>
                </div>
    
                {/* Valor e Acoes */}
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className={`font-medium ${
                      t.tipo === 'entrada' ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {t.tipo === 'entrada' ? '+' : '-'}{formatarValor(t.valor_final)}
                    </p>
                    {(t.desconto || 0) > 0 && (
                      <p className="text-xs text-gray-400">
                        Desc: {formatarValor(t.desconto)}
                      </p>
                    )}
                  </div>
    
                  {/* Acoes */}
                  <div className="flex gap-1">
                    {t.status === 'Pendente' && (
                      <button
                        onClick={() => handlePagar(t.id)}
                        className="p-1.5 text-green-600 hover:bg-green-50 rounded"
                        title="Marcar como pago/recebido"
                      >
                        <CheckCircle className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      onClick={() => handleEditar(t)}
                      className="p-1.5 text-blue-600 hover:bg-blue-50 rounded"
                      title="Editar"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleExcluir(t.id)}
                      className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                      title="Excluir"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
