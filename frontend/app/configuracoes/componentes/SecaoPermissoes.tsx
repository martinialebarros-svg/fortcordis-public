"use client";

// Aba Usuários: matriz de permissões por papel.
// Antes ficava dentro de app/configuracoes/page.tsx; o texto do bloco e o mesmo.


import { Save } from "lucide-react";
import type { ModuloPermissao, MatrizPermissaoPapel } from "../tipos";

type SecaoPermissoesProps = {
  carregarUsuariosPermissoes: () => Promise<void>;
  carregandoPermissoes: boolean;
  salvarPermissoes: () => Promise<void>;
  salvandoPermissoes: boolean;
  erroPermissoes: string;
  matrizPermissoes: MatrizPermissaoPapel[];
  modulosPermissoes: ModuloPermissao[];
  alternarPermissao: (papelId: number, modulo: string, campo: "visualizar" | "editar" | "excluir") => void;
};

export default function SecaoPermissoes({ carregarUsuariosPermissoes, carregandoPermissoes, salvarPermissoes, salvandoPermissoes, erroPermissoes, matrizPermissoes, modulosPermissoes, alternarPermissao }: SecaoPermissoesProps) {
  return (
    <>
      <div className="fc-settings-card xl:col-span-3">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Permissoes por papel</h3>
            <p className="text-sm text-gray-500">
              Marque o que cada papel pode visualizar, editar ou excluir.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={carregarUsuariosPermissoes}
              type="button"
              disabled={carregandoPermissoes}
              className="px-3 py-2 text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 disabled:opacity-50"
            >
              {carregandoPermissoes ? "Atualizando..." : "Atualizar"}
            </button>
            <button
              onClick={salvarPermissoes}
              type="button"
              disabled={salvandoPermissoes || carregandoPermissoes}
              className="flex items-center gap-2 px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {salvandoPermissoes ? "Salvando..." : "Salvar permissoes"}
            </button>
          </div>
        </div>

        {erroPermissoes ? (
          <div className="mb-4 p-3 rounded-lg bg-red-50 text-red-700 text-sm">
            {erroPermissoes}
          </div>
        ) : null}

        {carregandoPermissoes ? (
          <div className="py-8 text-center text-gray-500">Carregando matriz de permissoes...</div>
        ) : matrizPermissoes.length === 0 ? (
          <div className="py-8 text-center text-gray-500">Nenhum papel encontrado para configurar.</div>
        ) : (
          <div className="space-y-4">
            {matrizPermissoes.map((papel) => (
              <div key={papel.id} className="border border-gray-200 rounded-lg p-4">
                <div className="mb-3">
                  <p className="text-sm font-semibold text-gray-900">{papel.nome}</p>
                  {papel.descricao ? (
                    <p className="text-xs text-gray-500">{papel.descricao}</p>
                  ) : null}
                </div>

                <div className="overflow-x-auto">
                  <table className="min-w-full text-sm">
                    <thead className="bg-gray-50 text-gray-600">
                      <tr>
                        <th className="text-left px-3 py-2 font-medium">Modulo</th>
                        <th className="text-center px-3 py-2 font-medium">Visualizar</th>
                        <th className="text-center px-3 py-2 font-medium">Editar</th>
                        <th className="text-center px-3 py-2 font-medium">Excluir</th>
                      </tr>
                    </thead>
                    <tbody>
                      {modulosPermissoes.map((modulo) => {
                        const permissao = papel.permissoes.find((perm) => perm.modulo === modulo.codigo);
                        return (
                          <tr key={`${papel.id}-${modulo.codigo}`} className="border-t border-gray-100">
                            <td className="px-3 py-2 text-gray-800">{modulo.nome}</td>
                            <td className="px-3 py-2 text-center">
                              <input
                                type="checkbox"
                                checked={!!permissao?.visualizar}
                                onChange={() => alternarPermissao(papel.id, modulo.codigo, "visualizar")}
                                className="w-4 h-4 text-teal-600"
                              />
                            </td>
                            <td className="px-3 py-2 text-center">
                              <input
                                type="checkbox"
                                checked={!!permissao?.editar}
                                onChange={() => alternarPermissao(papel.id, modulo.codigo, "editar")}
                                className="w-4 h-4 text-teal-600"
                              />
                            </td>
                            <td className="px-3 py-2 text-center">
                              <input
                                type="checkbox"
                                checked={!!permissao?.excluir}
                                onChange={() => alternarPermissao(papel.id, modulo.codigo, "excluir")}
                                className="w-4 h-4 text-teal-600"
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
