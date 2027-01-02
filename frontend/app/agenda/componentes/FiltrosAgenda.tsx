"use client";

// Filtros da agenda: visão, período, busca, status, origem, paciente, tutor, clínica e serviço.
// Antes ficava dentro de app/agenda/page.tsx; o texto do bloco e o mesmo.

import type { Dispatch, SetStateAction } from "react";
import { AGENDA_STATUS_LIST } from "@/lib/agenda-shared-actions";
import { RefreshCw, Search, ChevronLeft, ChevronRight } from "lucide-react";
import type { Agendamento, FiltroOption, CarregarAgendamentosOptions, AgendaListaStatusDia, ModoVisualizacao } from "../tipos";
import { parseDateInput, hojeLocal } from "../utilitarios";

export type FiltrosAgendaProps = {
  setModoVisualizacao: Dispatch<SetStateAction<ModoVisualizacao>>;
  modoVisualizacao: ModoVisualizacao;
  filtroPeriodoInicio: string;
  setFiltroPeriodoInicio: Dispatch<SetStateAction<string>>;
  setFiltroPeriodoFim: Dispatch<SetStateAction<string>>;
  filtroPeriodoFim: string;
  navegarData: (dias: number) => void;
  filtroData: string;
  setFiltroData: Dispatch<SetStateAction<string>>;
  busca: string;
  setBusca: Dispatch<SetStateAction<string>>;
  filtroStatus: string;
  setFiltroStatus: Dispatch<SetStateAction<string>>;
  filtroOrigemAtendimento: string;
  setFiltroOrigemAtendimento: Dispatch<SetStateAction<string>>;
  carregarAgendamentos: (opcoes?: CarregarAgendamentosOptions) => Promise<void>;
  loading: boolean;
  filtroPacienteNome: string;
  setFiltroPacienteNome: Dispatch<SetStateAction<string>>;
  filtroTutorNome: string;
  setFiltroTutorNome: Dispatch<SetStateAction<string>>;
  filtroClinicaId: string;
  setFiltroClinicaId: Dispatch<SetStateAction<string>>;
  carregarOpcoesClinicasFiltro: () => Promise<boolean>;
  carregandoClinicasFiltro: boolean;
  opcoesClinicas: FiltroOption[];
  filtroServicoId: string;
  setFiltroServicoId: Dispatch<SetStateAction<string>>;
  carregarOpcoesServicosFiltro: () => Promise<boolean>;
  carregandoServicosFiltro: boolean;
  opcoesServicos: FiltroOption[];
  limparFiltrosAgenda: () => void;
  periodoConsulta: { inicio: string; fim: string; };
  alertasAgendaLista: AgendaListaStatusDia[];
  agendamentos: Agendamento[];
  getStatusColor: (status: string) => string;
};

export default function FiltrosAgenda({
  setModoVisualizacao,
  modoVisualizacao,
  filtroPeriodoInicio,
  setFiltroPeriodoInicio,
  setFiltroPeriodoFim,
  filtroPeriodoFim,
  navegarData,
  filtroData,
  setFiltroData,
  busca,
  setBusca,
  filtroStatus,
  setFiltroStatus,
  filtroOrigemAtendimento,
  setFiltroOrigemAtendimento,
  carregarAgendamentos,
  loading,
  filtroPacienteNome,
  setFiltroPacienteNome,
  filtroTutorNome,
  setFiltroTutorNome,
  filtroClinicaId,
  setFiltroClinicaId,
  carregarOpcoesClinicasFiltro,
  carregandoClinicasFiltro,
  opcoesClinicas,
  filtroServicoId,
  setFiltroServicoId,
  carregarOpcoesServicosFiltro,
  carregandoServicosFiltro,
  opcoesServicos,
  limparFiltrosAgenda,
  periodoConsulta,
  alertasAgendaLista,
  agendamentos,
  getStatusColor,
}: FiltrosAgendaProps) {
  return (
    <>
      <div className="fc-agenda-filters">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 2xl:flex-row 2xl:items-center">
          <div className="fc-agenda-view-tabs">
            <button
              onClick={() => setModoVisualizacao("lista")}
              className={`fc-agenda-view-tab ${modoVisualizacao === "lista" ? "fc-agenda-view-tab-active" : ""}`}
            >
              Lista
            </button>
            <button
              onClick={() => setModoVisualizacao("panoramica-dia")}
              className={`fc-agenda-view-tab ${modoVisualizacao === "panoramica-dia" ? "fc-agenda-view-tab-active" : ""}`}
            >
              Panoramica Dia
            </button>
            <button
              onClick={() => setModoVisualizacao("panoramica-semana")}
              className={`fc-agenda-view-tab ${modoVisualizacao === "panoramica-semana" ? "fc-agenda-view-tab-active" : ""}`}
            >
              Panoramica Semana
            </button>
          </div>
            {modoVisualizacao === "lista" ? (
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">De</span>
                  <input
                    type="date"
                    value={filtroPeriodoInicio}
                    onChange={(e) => {
                      const novaDataInicio = e.target.value || hojeLocal();
                      setFiltroPeriodoInicio(novaDataInicio);
                      setFiltroPeriodoFim(novaDataInicio);
                    }}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">Ate</span>
                  <input
                    type="date"
                    value={filtroPeriodoFim}
                    min={filtroPeriodoInicio || undefined}
                    onChange={(e) => setFiltroPeriodoFim(e.target.value || filtroPeriodoInicio || hojeLocal())}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => navegarData(modoVisualizacao === "panoramica-semana" ? -7 : -1)}
                  className="p-2 hover:bg-gray-100 rounded-lg"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <input
                  type="date"
                  value={filtroData}
                  onChange={(e) => setFiltroData(e.target.value || hojeLocal())}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
                <button 
                  onClick={() => navegarData(modoVisualizacao === "panoramica-semana" ? 7 : 1)}
                  className="p-2 hover:bg-gray-100 rounded-lg"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            )}

            {/* Busca local rápida */}
            <div className="flex-1 relative min-w-[220px]">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Busca local nos resultados..."
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Filtro status */}
            <select
              value={filtroStatus}
              onChange={(e) => setFiltroStatus(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="todos">Todos os status</option>
              {AGENDA_STATUS_LIST.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>

            <select
              value={filtroOrigemAtendimento}
              onChange={(e) => setFiltroOrigemAtendimento(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="todos">Todas as origens</option>
              <option value="clinica_parceira">Clinica parceira</option>
              <option value="domiciliar">Atendimento domiciliar</option>
            </select>

            <button
              onClick={() => carregarAgendamentos()}
              className="flex items-center justify-center gap-2 px-4 py-2 text-gray-600 hover:text-gray-900 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Atualizar
            </button>
          </div>

          {modoVisualizacao === "lista" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
              <input
                type="text"
                placeholder="Filtrar por animal"
                value={filtroPacienteNome}
                onChange={(e) => setFiltroPacienteNome(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
              <input
                type="text"
                placeholder="Filtrar por tutor"
                value={filtroTutorNome}
                onChange={(e) => setFiltroTutorNome(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
              <select
                value={filtroClinicaId}
                onChange={(e) => setFiltroClinicaId(e.target.value)}
                onFocus={() => void carregarOpcoesClinicasFiltro()}
                onPointerDown={() => void carregarOpcoesClinicasFiltro()}
                aria-busy={carregandoClinicasFiltro}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="todos">
                  {carregandoClinicasFiltro ? "Carregando clinicas..." : "Todas as clinicas"}
                </option>
                {opcoesClinicas.map((clinica) => (
                  <option key={clinica.id} value={String(clinica.id)}>
                    {clinica.nome}
                  </option>
                ))}
              </select>
              <select
                value={filtroServicoId}
                onChange={(e) => setFiltroServicoId(e.target.value)}
                onFocus={() => void carregarOpcoesServicosFiltro()}
                onPointerDown={() => void carregarOpcoesServicosFiltro()}
                aria-busy={carregandoServicosFiltro}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="todos">
                  {carregandoServicosFiltro ? "Carregando servicos..." : "Todos os servicos"}
                </option>
                {opcoesServicos.map((servico) => (
                  <option key={servico.id} value={String(servico.id)}>
                    {servico.nome}
                  </option>
                ))}
              </select>
            </div>
          )}

          {modoVisualizacao === "lista" && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => carregarAgendamentos()}
                className="px-3 py-1.5 text-sm text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg"
              >
                Aplicar filtros
              </button>
              <button
                type="button"
                onClick={limparFiltrosAgenda}
                className="px-3 py-1.5 text-sm text-gray-700 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-lg"
              >
                Limpar filtros
              </button>
              <span className="text-xs text-gray-500">
                Periodo ativo: {periodoConsulta.inicio} ate {periodoConsulta.fim}
              </span>
            </div>
          )}

          {modoVisualizacao === "lista" && (
            <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-gray-600">
                  Estado da agenda no periodo
                </span>
                <span className="text-xs text-gray-500">
                  {periodoConsulta.inicio} ate {periodoConsulta.fim}
                </span>
              </div>

              {alertasAgendaLista.length === 0 ? (
                <p className="text-sm text-emerald-700">
                  Sem fechamentos ou janelas especiais no periodo selecionado.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {alertasAgendaLista.map((alerta) => {
                    const dataLabel = parseDateInput(alerta.data).toLocaleDateString("pt-BR", {
                      weekday: "short",
                      day: "2-digit",
                      month: "2-digit",
                    });
                    const fechado = alerta.tipo === "fechada";
                    return (
                      <div
                        key={`${alerta.data}-${alerta.tipo}`}
                        className={`rounded-lg border px-2.5 py-1.5 text-xs ${
                          fechado
                            ? "border-red-200 bg-red-50 text-red-700"
                            : "border-amber-200 bg-amber-50 text-amber-700"
                        }`}
                        title={alerta.motivo}
                      >
                        <strong className="mr-1">{dataLabel}</strong>
                        {fechado ? "Agenda fechada" : "Janela especial"} ({alerta.inicio} as {alerta.fim})
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Chips de status */}
        <div className="fc-agenda-status-strip">
          {AGENDA_STATUS_LIST.map((status) => {
            const count = agendamentos.filter(a => a.status === status).length;
            return (
              <button
                key={status}
                onClick={() => setFiltroStatus(filtroStatus === status ? "todos" : status)}
                className={`fc-agenda-status-chip ${
                  filtroStatus === status
                    ? getStatusColor(status)
                    : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                }`}
              >
                {status} {count > 0 && `(${count})`}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}
