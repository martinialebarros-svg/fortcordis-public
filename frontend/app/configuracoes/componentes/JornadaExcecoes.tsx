"use client";

// Aba Empresa, Jornada da Agenda: exceções por data (horário especial).
// Antes ficava dentro de app/configuracoes/page.tsx; o texto do bloco e o mesmo.


import { formatCalendarDate } from "@/lib/calendar-date";
import type { ConfiguracoesSistema } from "../tipos";
import type { Dispatch, SetStateAction } from "react";

type JornadaExcecoesProps = {
  novaExcecaoData: string;
  somenteLeituraAgenda: boolean;
  setNovaExcecaoData: Dispatch<SetStateAction<string>>;
  novaExcecaoAtiva: boolean;
  setNovaExcecaoAtiva: Dispatch<SetStateAction<boolean>>;
  novaExcecaoInicio: string;
  setNovaExcecaoInicio: Dispatch<SetStateAction<string>>;
  novaExcecaoFim: string;
  setNovaExcecaoFim: Dispatch<SetStateAction<string>>;
  adicionarExcecao: () => void;
  novaExcecaoMotivo: string;
  setNovaExcecaoMotivo: Dispatch<SetStateAction<string>>;
  configEmpresa: ConfiguracoesSistema;
  removerExcecao: (data: string) => void;
};

export default function JornadaExcecoes({ novaExcecaoData, somenteLeituraAgenda, setNovaExcecaoData, novaExcecaoAtiva, setNovaExcecaoAtiva, novaExcecaoInicio, setNovaExcecaoInicio, novaExcecaoFim, setNovaExcecaoFim, adicionarExcecao, novaExcecaoMotivo, setNovaExcecaoMotivo, configEmpresa, removerExcecao }: JornadaExcecoesProps) {
  return (
    <>
      <div className="border border-gray-200 rounded-lg p-4 mt-4">
        <h3 className="text-sm font-semibold text-gray-800 mb-3">Excecoes por data (horario especial)</h3>
        <p className="text-xs text-gray-500 mb-3">
          Use para ampliar ou reduzir horario em um dia especifico. Exemplo: amanha das 08:00 as 18:00.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-3 mb-3">
          <input
            type="date"
            value={novaExcecaoData}
            disabled={somenteLeituraAgenda}
            onChange={(e) => setNovaExcecaoData(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg"
          />
          <label className="inline-flex items-center gap-2 px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-700">
            <input
              type="checkbox"
              checked={novaExcecaoAtiva}
              disabled={somenteLeituraAgenda}
              onChange={(e) => setNovaExcecaoAtiva(e.target.checked)}
              className="w-4 h-4 text-teal-600"
            />
            Agenda aberta
          </label>
          <input
            type="time"
            value={novaExcecaoInicio}
            disabled={somenteLeituraAgenda || !novaExcecaoAtiva}
            onChange={(e) => setNovaExcecaoInicio(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg disabled:bg-gray-100 disabled:text-gray-400"
          />
          <input
            type="time"
            value={novaExcecaoFim}
            disabled={somenteLeituraAgenda || !novaExcecaoAtiva}
            onChange={(e) => setNovaExcecaoFim(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg disabled:bg-gray-100 disabled:text-gray-400"
          />
          <button
            type="button"
            onClick={adicionarExcecao}
            disabled={somenteLeituraAgenda}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Adicionar excecao
          </button>
        </div>

        <input
          type="text"
          value={novaExcecaoMotivo}
          disabled={somenteLeituraAgenda}
          onChange={(e) => setNovaExcecaoMotivo(e.target.value)}
          placeholder="Motivo (opcional)"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg mb-4"
        />

        <div className="space-y-2">
          {configEmpresa.agenda_excecoes.length === 0 ? (
            <p className="text-sm text-gray-500">Nenhuma excecao cadastrada.</p>
          ) : (
            configEmpresa.agenda_excecoes.map((excecao) => (
              <div
                key={excecao.data}
                className="flex items-center justify-between gap-3 px-3 py-2 border border-gray-200 rounded-lg"
              >
                <div className="text-sm text-gray-700">
                  <span className="font-medium">{formatCalendarDate(excecao.data)}</span>
                  <span className="mx-2 text-gray-400">|</span>
                  {excecao.ativo ? (
                    <span className="text-emerald-700 font-medium">
                      Aberta {excecao.inicio} as {excecao.fim}
                    </span>
                  ) : (
                    <span className="text-red-700 font-medium">Fechada</span>
                  )}
                  {(excecao.motivo || "").trim() ? (
                    <span className="ml-2 text-gray-600">- {excecao.motivo}</span>
                  ) : null}
                </div>
                <button
                  type="button"
                  disabled={somenteLeituraAgenda}
                  onClick={() => removerExcecao(excecao.data)}
                  className="px-2 py-1 text-xs text-red-600 hover:bg-red-50 rounded"
                >
                  Remover
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </>
  );
}
