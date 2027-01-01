"use client";

// Aba Empresa, Jornada da Agenda: feriados com agenda fechada.
// Antes ficava dentro de app/configuracoes/page.tsx; o texto do bloco e o mesmo.


import { formatCalendarDate } from "@/lib/calendar-date";
import type { ConfiguracoesSistema } from "../tipos";
import type { Dispatch, SetStateAction } from "react";

type JornadaFeriadosProps = {
  novoFeriadoData: string;
  somenteLeituraAgenda: boolean;
  setNovoFeriadoData: Dispatch<SetStateAction<string>>;
  novoFeriadoTipo: "local" | "nacional";
  setNovoFeriadoTipo: Dispatch<SetStateAction<"local" | "nacional">>;
  novoFeriadoDescricao: string;
  setNovoFeriadoDescricao: Dispatch<SetStateAction<string>>;
  adicionarFeriado: () => void;
  configEmpresa: ConfiguracoesSistema;
  removerFeriado: (data: string) => void;
};

export default function JornadaFeriados({ novoFeriadoData, somenteLeituraAgenda, setNovoFeriadoData, novoFeriadoTipo, setNovoFeriadoTipo, novoFeriadoDescricao, setNovoFeriadoDescricao, adicionarFeriado, configEmpresa, removerFeriado }: JornadaFeriadosProps) {
  return (
    <>
      <div className="border border-gray-200 rounded-lg p-4">
        <h3 className="text-sm font-semibold text-gray-800 mb-3">Feriados com agenda fechada</h3>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-4">
          <input
            type="date"
            value={novoFeriadoData}
            disabled={somenteLeituraAgenda}
            onChange={(e) => setNovoFeriadoData(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg"
          />
          <select
            value={novoFeriadoTipo}
            disabled={somenteLeituraAgenda}
            onChange={(e) => setNovoFeriadoTipo((e.target.value === "nacional" ? "nacional" : "local"))}
            className="px-3 py-2 border border-gray-300 rounded-lg"
          >
            <option value="local">Local</option>
            <option value="nacional">Nacional</option>
          </select>
          <input
            type="text"
            value={novoFeriadoDescricao}
            disabled={somenteLeituraAgenda}
            onChange={(e) => setNovoFeriadoDescricao(e.target.value)}
            placeholder="Descricao (opcional)"
            className="px-3 py-2 border border-gray-300 rounded-lg md:col-span-2"
          />
        </div>

        <button
          type="button"
          onClick={adicionarFeriado}
          disabled={somenteLeituraAgenda}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          Adicionar feriado
        </button>

        <div className="mt-4 space-y-2">
          {configEmpresa.agenda_feriados.length === 0 ? (
            <p className="text-sm text-gray-500">Nenhum feriado cadastrado.</p>
          ) : (
            configEmpresa.agenda_feriados.map((feriado) => (
              <div
                key={feriado.data}
                className="flex items-center justify-between gap-3 px-3 py-2 border border-gray-200 rounded-lg"
              >
                <div className="text-sm text-gray-700">
                  <span className="font-medium">{formatCalendarDate(feriado.data)}</span>
                  <span className="mx-2 text-gray-400">|</span>
                  <span className="uppercase text-xs font-semibold text-orange-700">
                    {feriado.tipo || "local"}
                  </span>
                  {(feriado.descricao || "").trim() ? (
                    <span className="ml-2 text-gray-600">- {feriado.descricao}</span>
                  ) : null}
                </div>
                <button
                  type="button"
                  disabled={somenteLeituraAgenda}
                  onClick={() => removerFeriado(feriado.data)}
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
