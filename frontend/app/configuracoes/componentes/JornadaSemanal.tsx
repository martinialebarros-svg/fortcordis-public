"use client";

// Aba Empresa, Jornada da Agenda: horários de cada dia da semana.
// Antes ficava dentro de app/configuracoes/page.tsx; o texto do bloco e o mesmo.


import { AgendaSemanalConfig, DIAS_SEMANA_LABELS } from "@/lib/agenda-config";
import type { DiaSemanaKey } from "@/lib/agenda-config";

type JornadaSemanalProps = {
  agendaSemanalAtual: AgendaSemanalConfig;
  somenteLeituraAgenda: boolean;
  atualizarJornadaDia: (dia: DiaSemanaKey, campo: "ativo" | "inicio" | "fim", valor: string | boolean) => void;
};

export default function JornadaSemanal({ agendaSemanalAtual, somenteLeituraAgenda, atualizarJornadaDia }: JornadaSemanalProps) {
  return (
    <>
      <div className="overflow-x-auto mb-6">
        <table className="min-w-full text-sm border border-gray-200 rounded-lg">
          <thead className="bg-gray-50 text-gray-600">
            <tr>
              <th className="text-left px-3 py-2 font-medium">Dia</th>
              <th className="text-left px-3 py-2 font-medium">Aberta</th>
              <th className="text-left px-3 py-2 font-medium">Abre</th>
              <th className="text-left px-3 py-2 font-medium">Fecha</th>
            </tr>
          </thead>
          <tbody>
            {DIAS_SEMANA_LABELS.map((dia) => {
              const cfg = agendaSemanalAtual[dia.id];
              return (
                <tr key={dia.id} className="border-t border-gray-100">
                  <td className="px-3 py-2 text-gray-800">{dia.nome}</td>
                  <td className="px-3 py-2">
                    <input
                      type="checkbox"
                      checked={cfg.ativo}
                      disabled={somenteLeituraAgenda}
                      onChange={(e) => atualizarJornadaDia(dia.id, "ativo", e.target.checked)}
                      className="w-4 h-4 text-teal-600"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="time"
                      value={cfg.inicio}
                      disabled={somenteLeituraAgenda || !cfg.ativo}
                      onChange={(e) => atualizarJornadaDia(dia.id, "inicio", e.target.value)}
                      className="px-3 py-2 border border-gray-300 rounded-lg disabled:bg-gray-100 disabled:text-gray-400"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="time"
                      value={cfg.fim}
                      disabled={somenteLeituraAgenda || !cfg.ativo}
                      onChange={(e) => atualizarJornadaDia(dia.id, "fim", e.target.value)}
                      className="px-3 py-2 border border-gray-300 rounded-lg disabled:bg-gray-100 disabled:text-gray-400"
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
