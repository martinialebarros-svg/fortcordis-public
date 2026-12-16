"use client";

import type { Dispatch, SetStateAction } from "react";
import { Search } from "lucide-react";
import { CATEGORIAS_TRANSACAO } from "../constantes";
import { descricaoFormaPagamentoConfig, normalizarCodigoFormaPagamento } from "@/lib/agenda-shared-actions";
import type { FinanceiroActiveTab, FinanceiroLoadOrigin } from "@/lib/financeiro-loading";
import type { FormaPagamentoConfig } from "@/lib/agenda-shared-actions";
import type { ClinicaOption, ServicoOption } from "../tipos";

export interface FiltrosFinanceiroProps {
  abaAtiva: FinanceiroActiveTab;
  busca: string;
  setBusca: Dispatch<SetStateAction<string>>;
  filtroStatusTransacao: string;
  filtroStatusOS: string;
  setFiltroStatusTransacao: Dispatch<SetStateAction<string>>;
  setFiltroStatusOS: Dispatch<SetStateAction<string>>;
  filtroDataInicio: string;
  setFiltroDataInicio: Dispatch<SetStateAction<string>>;
  filtroDataFim: string;
  setFiltroDataFim: Dispatch<SetStateAction<string>>;
  filtroTipo: string;
  setFiltroTipo: Dispatch<SetStateAction<string>>;
  filtroCategoria: string;
  setFiltroCategoria: Dispatch<SetStateAction<string>>;
  filtroFormaPagamento: string;
  setFiltroFormaPagamento: Dispatch<SetStateAction<string>>;
  formasPagamentoDisponiveis: FormaPagamentoConfig[];
  filtroClinicaOS: string;
  setFiltroClinicaOS: Dispatch<SetStateAction<string>>;
  clinicas: ClinicaOption[];
  filtroOrigemAtendimentoOS: string;
  setFiltroOrigemAtendimentoOS: Dispatch<SetStateAction<string>>;
  filtroServicoOS: string;
  setFiltroServicoOS: Dispatch<SetStateAction<string>>;
  servicos: ServicoOption[];
  filtroTipoHorarioOS: string;
  setFiltroTipoHorarioOS: Dispatch<SetStateAction<string>>;
  carregarDados: (origem?: FinanceiroLoadOrigin) => Promise<void>;
  limparFiltros: () => void;
}

export default function FiltrosFinanceiro({
  abaAtiva,
  busca,
  setBusca,
  filtroStatusTransacao,
  filtroStatusOS,
  setFiltroStatusTransacao,
  setFiltroStatusOS,
  filtroDataInicio,
  setFiltroDataInicio,
  filtroDataFim,
  setFiltroDataFim,
  filtroTipo,
  setFiltroTipo,
  filtroCategoria,
  setFiltroCategoria,
  filtroFormaPagamento,
  setFiltroFormaPagamento,
  formasPagamentoDisponiveis,
  filtroClinicaOS,
  setFiltroClinicaOS,
  clinicas,
  filtroOrigemAtendimentoOS,
  setFiltroOrigemAtendimentoOS,
  filtroServicoOS,
  setFiltroServicoOS,
  servicos,
  filtroTipoHorarioOS,
  setFiltroTipoHorarioOS,
  carregarDados,
  limparFiltros,
}: FiltrosFinanceiroProps) {
  return (
    <div className="fc-finance-filters">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative md:col-span-2 lg:col-span-2">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <input
            type="text"
            placeholder={
              abaAtiva === "transacoes"
                ? "Buscar transacao..."
                : abaAtiva === "cobrancas"
                  ? "Buscar destinatario, paciente ou OS..."
                  : "Buscar OS..."
            }
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
          />
        </div>

        <select
          value={abaAtiva === "transacoes" ? filtroStatusTransacao : filtroStatusOS}
          onChange={(e) =>
            abaAtiva === "transacoes"
              ? setFiltroStatusTransacao(e.target.value)
              : setFiltroStatusOS(e.target.value)
          }
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
        >
          <option value="todos">Todos os status</option>
          <option value="Pendente">Pendente</option>
          {abaAtiva === "transacoes" ? (
            <option value="Recebido">Recebido</option>
          ) : null}
          <option value="Pago">Pago</option>
          <option value="Cancelado">Cancelado</option>
        </select>

        <div className="grid grid-cols-2 gap-2">
          <input
            type="date"
            value={filtroDataInicio}
            onChange={(e) => setFiltroDataInicio(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
            title="Data inicio"
          />
          <input
            type="date"
            value={filtroDataFim}
            onChange={(e) => setFiltroDataFim(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
            title="Data fim"
          />
        </div>

        {abaAtiva === "transacoes" && (
          <>
            <select
              value={filtroTipo}
              onChange={(e) => setFiltroTipo(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
            >
              <option value="todos">Todos os tipos</option>
              <option value="entrada">Entradas</option>
              <option value="saida">Saidas</option>
            </select>

            <select
              value={filtroCategoria}
              onChange={(e) => setFiltroCategoria(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
            >
              <option value="todos">Todas categorias</option>
              {CATEGORIAS_TRANSACAO.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.nome}
                </option>
              ))}
            </select>

            <select
              value={filtroFormaPagamento}
              onChange={(e) => setFiltroFormaPagamento(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
            >
              <option value="todos">Todas formas</option>
              {formasPagamentoDisponiveis.map((fp) => {
                const codigo = normalizarCodigoFormaPagamento(fp.codigo);
                return (
                  <option key={`${codigo}-${fp.id ?? "fallback"}`} value={codigo}>
                    {descricaoFormaPagamentoConfig(fp)}
                  </option>
                );
              })}
            </select>
          </>
        )}

        {(abaAtiva === "ordens" || abaAtiva === "cobrancas") && (
          <>
            <select
              value={filtroClinicaOS}
              onChange={(e) => setFiltroClinicaOS(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
            >
              <option value="todos">Todas clinicas</option>
              {clinicas.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.nome}
                </option>
              ))}
            </select>

            <select
              value={filtroOrigemAtendimentoOS}
              onChange={(e) => setFiltroOrigemAtendimentoOS(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
            >
              <option value="todos">Todas origens</option>
              <option value="clinica_parceira">Clinica parceira</option>
              <option value="domiciliar">Atendimento domiciliar</option>
            </select>

            <select
              value={filtroServicoOS}
              onChange={(e) => setFiltroServicoOS(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
            >
              <option value="todos">Todos servicos</option>
              {servicos.map((s) => (
                <option key={s.id} value={String(s.id)}>
                  {s.nome}
                </option>
              ))}
            </select>

            <select
              value={filtroTipoHorarioOS}
              onChange={(e) => setFiltroTipoHorarioOS(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
            >
              <option value="todos">Todos horarios</option>
              <option value="comercial">Comercial</option>
              <option value="plantao">Plantao</option>
            </select>
          </>
        )}
      </div>

      <div className="flex flex-wrap gap-2 mt-3">
        <button
          onClick={() => void carregarDados()}
          className="fc-finance-secondary"
        >
          Atualizar
        </button>
        <button
          onClick={limparFiltros}
          className="fc-finance-secondary"
        >
          Limpar filtros
        </button>
      </div>
    </div>
  );
}
