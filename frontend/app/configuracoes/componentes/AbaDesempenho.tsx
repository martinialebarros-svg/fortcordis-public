"use client";

// Aba Desempenho das configurações (só admin): latência do servidor e desempenho das telas.
// Antes ficava dentro de app/configuracoes/page.tsx; o texto do bloco e o mesmo.


import { Activity, RefreshCw } from "lucide-react";
import type { LatenciaRuntimeResumo, DesempenhoFrontendResumo } from "../tipos";
import type { Dispatch, SetStateAction } from "react";

type AbaDesempenhoProps = {
  janelaLatenciaRuntime: 6 | 24 | 168;
  setJanelaLatenciaRuntime: Dispatch<SetStateAction<6 | 24 | 168>>;
  carregarLatenciaRuntime: () => Promise<void>;
  statusLatenciaRuntime: "idle" | "loading" | "error";
  erroLatenciaRuntime: string;
  latenciaRuntime: LatenciaRuntimeResumo | null;
  formatarMilissegundos: (valor?: number | null | undefined) => string;
  formatarDataHora: (valor?: string | null | undefined) => string;
  desempenhoFrontend: DesempenhoFrontendResumo | null;
};

export default function AbaDesempenho({ janelaLatenciaRuntime, setJanelaLatenciaRuntime, carregarLatenciaRuntime, statusLatenciaRuntime, erroLatenciaRuntime, latenciaRuntime, formatarMilissegundos, formatarDataHora, desempenhoFrontend }: AbaDesempenhoProps) {
  return (
    <>
      <div className="fc-settings-content space-y-6">
        <div className="fc-settings-card">
          <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
            <div>
              <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <Activity className="w-5 h-5 text-teal-600" />
                Latência por endpoint e release
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                Histórico agregado das rotas prioritárias. Não inclui URL, paciente, usuário ou conteúdo clínico.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <select
                aria-label="Janela de telemetria"
                value={janelaLatenciaRuntime}
                onChange={(event) => setJanelaLatenciaRuntime(Number(event.target.value) as 6 | 24 | 168)}
                className="px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
              >
                <option value={6}>Últimas 6 horas</option>
                <option value={24}>Últimas 24 horas</option>
                <option value={168}>Últimos 7 dias</option>
              </select>
              <button
                type="button"
                onClick={carregarLatenciaRuntime}
                disabled={statusLatenciaRuntime === "loading"}
                className="inline-flex items-center gap-2 px-3 py-2 text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 disabled:opacity-50"
              >
                <RefreshCw className="w-4 h-4" />
                {statusLatenciaRuntime === "loading" ? "Atualizando..." : "Atualizar"}
              </button>
            </div>
          </div>

          {erroLatenciaRuntime ? (
            <div className="p-3 rounded-lg bg-red-50 text-red-700 text-sm">{erroLatenciaRuntime}</div>
          ) : null}

          {statusLatenciaRuntime === "loading" && !latenciaRuntime ? (
            <div className="py-8 text-center text-gray-500">Carregando telemetria...</div>
          ) : !latenciaRuntime?.available ? (
            <div className="p-4 rounded-lg bg-amber-50 text-amber-800 text-sm">
              A telemetria persistida ainda não está disponível. Confirme a migração deste release antes de avaliar os números.
            </div>
          ) : latenciaRuntime.groups.length === 0 ? (
            <div className="py-8 text-center text-gray-500">
              Nenhuma amostra nas últimas {latenciaRuntime.hours} horas. Navegue por uma rota prioritária e atualize este painel.
            </div>
          ) : (
            <>
              <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
                <span>Retenção: {latenciaRuntime.retention_days} dias</span>
                {latenciaRuntime.truncated ? (
                  <span className="text-amber-700">A consulta atingiu o limite de amostras; amplie a filtragem antes de concluir.</span>
                ) : null}
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead className="bg-gray-50 text-gray-600">
                    <tr>
                      <th className="text-left px-3 py-2 font-medium">Endpoint</th>
                      <th className="text-left px-3 py-2 font-medium">Release</th>
                      <th className="text-right px-3 py-2 font-medium">Amostras</th>
                      <th className="text-right px-3 py-2 font-medium">p50</th>
                      <th className="text-right px-3 py-2 font-medium">p95</th>
                      <th className="text-right px-3 py-2 font-medium">p99</th>
                      <th className="text-right px-3 py-2 font-medium">Máximo</th>
                      <th className="text-right px-3 py-2 font-medium">
                        &gt; {formatarMilissegundos(latenciaRuntime.slow_request_threshold_ms)}
                      </th>
                      <th className="text-right px-3 py-2 font-medium">Banco p95</th>
                      <th className="text-right px-3 py-2 font-medium">App p95</th>
                      <th className="text-right px-3 py-2 font-medium">Consultas p95</th>
                      <th className="text-right px-3 py-2 font-medium">Pool p95</th>
                      <th className="text-right px-3 py-2 font-medium">5xx</th>
                      <th className="text-left px-3 py-2 font-medium">Última amostra</th>
                    </tr>
                  </thead>
                  <tbody>
                    {latenciaRuntime.groups.map((grupo) => (
                      <tr key={`${grupo.endpoint}-${grupo.release_id}`} className="border-t border-gray-100">
                        <td className="px-3 py-2 font-mono text-xs text-gray-800">{grupo.endpoint}</td>
                        <td className="px-3 py-2 font-mono text-xs text-gray-700">{grupo.release_id}</td>
                        <td className="px-3 py-2 text-right text-gray-700">{grupo.request_count}</td>
                        <td className="px-3 py-2 text-right text-gray-700">{formatarMilissegundos(grupo.p50_ms)}</td>
                        <td className="px-3 py-2 text-right font-medium text-gray-900">{formatarMilissegundos(grupo.p95_ms)}</td>
                        <td className="px-3 py-2 text-right text-gray-700">{formatarMilissegundos(grupo.p99_ms)}</td>
                        <td className="px-3 py-2 text-right text-gray-700">{formatarMilissegundos(grupo.max_ms)}</td>
                        <td className="px-3 py-2 text-right">
                          <span className={grupo.slow_request_count > 0 ? "text-amber-700 font-medium" : "text-gray-700"}>
                            {grupo.slow_request_count}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-right text-gray-700">{formatarMilissegundos(grupo.database_p95_ms)}</td>
                        <td className="px-3 py-2 text-right text-gray-700">{formatarMilissegundos(grupo.application_p95_ms)}</td>
                        <td className="px-3 py-2 text-right text-gray-700">
                          {grupo.database_query_count_p95 === null ? "—" : Math.round(grupo.database_query_count_p95)}
                        </td>
                        <td className="px-3 py-2 text-right text-gray-700">{formatarMilissegundos(grupo.pool_wait_p95_ms)}</td>
                        <td className="px-3 py-2 text-right">
                          <span className={grupo.error_5xx_count > 0 ? "text-red-700 font-medium" : "text-gray-700"}>
                            {grupo.error_5xx_count}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-xs text-gray-500">{formatarDataHora(grupo.last_seen_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        <div className="fc-settings-card">
          <div className="mb-5">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <Activity className="w-5 h-5 text-teal-600" />
              Tempo percebido no navegador
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              Navegações reais agregadas por página e release. Não inclui URL completa, usuário, paciente ou conteúdo clínico.
            </p>
          </div>

          {!desempenhoFrontend?.available ? (
            <div className="p-4 rounded-lg bg-amber-50 text-amber-800 text-sm">
              A telemetria do navegador ainda não está disponível neste release.
            </div>
          ) : desempenhoFrontend.groups.length === 0 ? (
            <div className="py-8 text-center text-gray-500">
              Nenhuma navegação monitorada nas últimas {desempenhoFrontend.hours} horas.
            </div>
          ) : (
            <>
              <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
                <span>Retenção: {desempenhoFrontend.retention_days} dias</span>
                <span>
                  Lento: conteúdo acima de {formatarMilissegundos(desempenhoFrontend.slow_content_threshold_ms)}
                </span>
                {desempenhoFrontend.truncated ? (
                  <span className="text-amber-700">A consulta atingiu o limite de amostras.</span>
                ) : null}
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead className="bg-gray-50 text-gray-600">
                    <tr>
                      <th className="text-left px-3 py-2 font-medium">Página</th>
                      <th className="text-left px-3 py-2 font-medium">Navegação</th>
                      <th className="text-left px-3 py-2 font-medium">Release</th>
                      <th className="text-right px-3 py-2 font-medium">Amostras</th>
                      <th className="text-right px-3 py-2 font-medium">Estrutura p95</th>
                      <th className="text-right px-3 py-2 font-medium">Conteúdo p50</th>
                      <th className="text-right px-3 py-2 font-medium">Conteúdo p95</th>
                      <th className="text-right px-3 py-2 font-medium">Conteúdo p99</th>
                      <th className="text-right px-3 py-2 font-medium">Máximo</th>
                      <th className="text-right px-3 py-2 font-medium">Lentas</th>
                      <th className="text-right px-3 py-2 font-medium">Parciais</th>
                      <th className="text-right px-3 py-2 font-medium">Timeouts</th>
                      <th className="text-right px-3 py-2 font-medium">Canceladas</th>
                      <th className="text-right px-3 py-2 font-medium">Erros</th>
                      <th className="text-left px-3 py-2 font-medium">Última amostra</th>
                    </tr>
                  </thead>
                  <tbody>
                    {desempenhoFrontend.groups.map((grupo) => (
                      <tr
                        key={`${grupo.route_group}-${grupo.release_id}-${grupo.navigation_type}`}
                        className="border-t border-gray-100"
                      >
                        <td className="px-3 py-2 font-mono text-xs text-gray-800">{grupo.route_group}</td>
                        <td className="px-3 py-2 text-gray-700">
                          {grupo.navigation_type === "initial" ? "Entrada" : "Interna"}
                        </td>
                        <td className="px-3 py-2 font-mono text-xs text-gray-700">{grupo.release_id}</td>
                        <td className="px-3 py-2 text-right text-gray-700">{grupo.sample_count}</td>
                        <td className="px-3 py-2 text-right text-gray-700">{formatarMilissegundos(grupo.shell_p95_ms)}</td>
                        <td className="px-3 py-2 text-right text-gray-700">{formatarMilissegundos(grupo.content_p50_ms)}</td>
                        <td className="px-3 py-2 text-right font-medium text-gray-900">{formatarMilissegundos(grupo.content_p95_ms)}</td>
                        <td className="px-3 py-2 text-right text-gray-700">{formatarMilissegundos(grupo.content_p99_ms)}</td>
                        <td className="px-3 py-2 text-right text-gray-700">{formatarMilissegundos(grupo.content_max_ms)}</td>
                        <td className="px-3 py-2 text-right text-amber-700">{grupo.slow_content_count}</td>
                        <td className="px-3 py-2 text-right text-gray-700">{grupo.partial_count}</td>
                        <td className="px-3 py-2 text-right text-red-700">{grupo.timeout_count}</td>
                        <td className="px-3 py-2 text-right text-gray-700">{grupo.cancelled_count}</td>
                        <td className="px-3 py-2 text-right text-red-700">{grupo.error_count}</td>
                        <td className="px-3 py-2 text-xs text-gray-500">{formatarDataHora(grupo.last_seen_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}
