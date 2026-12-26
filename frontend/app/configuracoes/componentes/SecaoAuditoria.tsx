"use client";

// Aba Usuários: auditoria de ações, com filtros e detalhes.
// Antes ficava dentro de app/configuracoes/page.tsx; o texto do bloco e o mesmo.


import { Fragment } from "react";
import type { AuditoriaEventoItem } from "../tipos";
import type { Dispatch, ReactElement, SetStateAction } from "react";

type SecaoAuditoriaProps = {
  carregarAuditoria: () => Promise<void>;
  carregandoAuditoria: boolean;
  filtroAuditoriaModulo: string;
  setFiltroAuditoriaModulo: Dispatch<SetStateAction<string>>;
  auditoriaModulos: string[];
  filtroAuditoriaAcao: string;
  setFiltroAuditoriaAcao: Dispatch<SetStateAction<string>>;
  auditoriaAcoes: string[];
  filtroAuditoriaDataInicio: string;
  setFiltroAuditoriaDataInicio: Dispatch<SetStateAction<string>>;
  filtroAuditoriaDataFim: string;
  setFiltroAuditoriaDataFim: Dispatch<SetStateAction<string>>;
  filtroAuditoriaBusca: string;
  setFiltroAuditoriaBusca: Dispatch<SetStateAction<string>>;
  auditoriaTotal: number;
  erroAuditoria: string;
  auditoriaItens: AuditoriaEventoItem[];
  auditoriaExpandida: Record<number, boolean>;
  formatarDataHora: (valor?: string | null | undefined) => string;
  setAuditoriaExpandida: Dispatch<SetStateAction<Record<number, boolean>>>;
  renderizarDetalhesAuditoria: (detalhes?: Record<string, any> | undefined) => ReactElement | null;
};

export default function SecaoAuditoria({ carregarAuditoria, carregandoAuditoria, filtroAuditoriaModulo, setFiltroAuditoriaModulo, auditoriaModulos, filtroAuditoriaAcao, setFiltroAuditoriaAcao, auditoriaAcoes, filtroAuditoriaDataInicio, setFiltroAuditoriaDataInicio, filtroAuditoriaDataFim, setFiltroAuditoriaDataFim, filtroAuditoriaBusca, setFiltroAuditoriaBusca, auditoriaTotal, erroAuditoria, auditoriaItens, auditoriaExpandida, formatarDataHora, setAuditoriaExpandida, renderizarDetalhesAuditoria }: SecaoAuditoriaProps) {
  return (
    <>
      <div className="fc-settings-card xl:col-span-3">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Auditoria de acoes</h3>
            <p className="text-sm text-gray-500">
              Registros de quem cadastrou, alterou status, recebeu, cancelou ou excluiu.
            </p>
          </div>
          <button
            onClick={carregarAuditoria}
            type="button"
            disabled={carregandoAuditoria}
            className="px-3 py-2 text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 disabled:opacity-50"
          >
            {carregandoAuditoria ? "Atualizando..." : "Atualizar log"}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-3 mb-4">
          <select
            value={filtroAuditoriaModulo}
            onChange={(e) => setFiltroAuditoriaModulo(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg"
          >
            <option value="todos">Todos modulos</option>
            {auditoriaModulos.map((modulo) => (
              <option key={modulo} value={modulo}>
                {modulo}
              </option>
            ))}
          </select>

          <select
            value={filtroAuditoriaAcao}
            onChange={(e) => setFiltroAuditoriaAcao(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg"
          >
            <option value="todos">Todas acoes</option>
            {auditoriaAcoes.map((acao) => (
              <option key={acao} value={acao}>
                {acao}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={filtroAuditoriaDataInicio}
            onChange={(e) => setFiltroAuditoriaDataInicio(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg"
          />

          <input
            type="date"
            value={filtroAuditoriaDataFim}
            onChange={(e) => setFiltroAuditoriaDataFim(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg"
          />

          <input
            type="text"
            value={filtroAuditoriaBusca}
            onChange={(e) => setFiltroAuditoriaBusca(e.target.value)}
            placeholder="Buscar usuario, email ou descricao"
            className="px-3 py-2 border border-gray-300 rounded-lg"
          />
        </div>

        <div className="mb-4 flex gap-2">
          <button
            onClick={carregarAuditoria}
            type="button"
            disabled={carregandoAuditoria}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            Filtrar
          </button>
          <button
            onClick={() => {
              setFiltroAuditoriaModulo("todos");
              setFiltroAuditoriaAcao("todos");
              setFiltroAuditoriaDataInicio("");
              setFiltroAuditoriaDataFim("");
              setFiltroAuditoriaBusca("");
            }}
            type="button"
            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
          >
            Limpar filtros
          </button>
          <div className="ml-auto text-sm text-gray-500 self-center">
            {auditoriaTotal} registro(s)
          </div>
        </div>

        {erroAuditoria ? (
          <div className="mb-4 p-3 rounded-lg bg-red-50 text-red-700 text-sm">
            {erroAuditoria}
          </div>
        ) : null}

        {carregandoAuditoria ? (
          <div className="py-8 text-center text-gray-500">Carregando auditoria...</div>
        ) : auditoriaItens.length === 0 ? (
          <div className="py-8 text-center text-gray-500">Nenhum registro encontrado.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="text-left px-3 py-2 font-medium">Data/Hora</th>
                  <th className="text-left px-3 py-2 font-medium">Usuario</th>
                  <th className="text-left px-3 py-2 font-medium">Acao</th>
                  <th className="text-left px-3 py-2 font-medium">Modulo</th>
                  <th className="text-left px-3 py-2 font-medium">Descricao</th>
                  <th className="text-left px-3 py-2 font-medium">Detalhes</th>
                </tr>
              </thead>
              <tbody>
                {auditoriaItens.map((item) => {
                  const temDetalhes = !!item.detalhes && Object.keys(item.detalhes).length > 0;
                  const expandido = !!auditoriaExpandida[item.id];
                  return (
                    <Fragment key={item.id}>
                      <tr className="border-t border-gray-100">
                        <td className="px-3 py-2 text-gray-700">{formatarDataHora(item.created_at)}</td>
                        <td className="px-3 py-2 text-gray-700">
                          <div className="font-medium text-gray-900">{item.usuario_nome || "-"}</div>
                          <div className="text-xs text-gray-500">{item.usuario_email || "-"}</div>
                        </td>
                        <td className="px-3 py-2">
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-50 text-blue-700">
                            {item.acao}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-gray-700">
                          <div>{item.modulo}</div>
                          <div className="text-xs text-gray-500">
                            {item.entidade}
                            {item.entidade_id ? ` #${item.entidade_id}` : ""}
                          </div>
                        </td>
                        <td className="px-3 py-2 text-gray-700">
                          <div>{item.descricao || "-"}</div>
                          {item.rota ? (
                            <div className="text-xs text-gray-500">
                              {item.metodo || "-"} {item.rota}
                            </div>
                          ) : null}
                        </td>
                        <td className="px-3 py-2">
                          {temDetalhes ? (
                            <button
                              type="button"
                              onClick={() =>
                                setAuditoriaExpandida((atual) => ({ ...atual, [item.id]: !atual[item.id] }))
                              }
                              className="text-xs font-medium text-blue-600 hover:underline"
                            >
                              {expandido ? "Ocultar" : "Ver detalhes"}
                            </button>
                          ) : (
                            <span className="text-xs text-gray-400">-</span>
                          )}
                        </td>
                      </tr>
                      {temDetalhes && expandido ? (
                        <tr className="border-t border-gray-100 bg-gray-50">
                          <td colSpan={6} className="py-3">
                            <div className="sticky left-0 w-fit max-w-[90vw] px-3">
                              {renderizarDetalhesAuditoria(item.detalhes)}
                            </div>
                          </td>
                        </tr>
                      ) : null}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
