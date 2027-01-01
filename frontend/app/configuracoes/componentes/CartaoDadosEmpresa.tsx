"use client";

// Aba Empresa: cartão Dados da Empresa.
// Antes ficava dentro de app/configuracoes/page.tsx; o texto do bloco e o mesmo.


import { Building2, Save } from "lucide-react";
import type { ConfiguracoesSistema } from "../tipos";
import type { Dispatch, SetStateAction } from "react";

type CartaoDadosEmpresaProps = {
  configEmpresa: ConfiguracoesSistema;
  setConfigEmpresa: Dispatch<SetStateAction<ConfiguracoesSistema>>;
  salvarConfigEmpresa: () => Promise<void>;
  salvando: boolean;
};

export default function CartaoDadosEmpresa({ configEmpresa, setConfigEmpresa, salvarConfigEmpresa, salvando }: CartaoDadosEmpresaProps) {
  return (
    <>
      <div className="fc-settings-card">
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Building2 className="w-5 h-5 text-teal-600" />
          Dados da Empresa
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Nome da Empresa
            </label>
            <input
              type="text"
              value={configEmpresa.nome_empresa ?? ""}
              onChange={(e) => setConfigEmpresa({ ...configEmpresa, nome_empresa: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              E-mail
            </label>
            <input
              type="email"
              value={configEmpresa.email ?? ""}
              onChange={(e) => setConfigEmpresa({ ...configEmpresa, email: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Telefone
            </label>
            <input
              type="text"
              value={configEmpresa.telefone ?? ""}
              onChange={(e) => setConfigEmpresa({ ...configEmpresa, telefone: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Website
            </label>
            <input
              type="text"
              value={configEmpresa.website ?? ""}
              onChange={(e) => setConfigEmpresa({ ...configEmpresa, website: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Endereço
            </label>
            <input
              type="text"
              value={configEmpresa.endereco ?? ""}
              onChange={(e) => setConfigEmpresa({ ...configEmpresa, endereco: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Cidade
            </label>
            <input
              type="text"
              value={configEmpresa.cidade ?? ""}
              onChange={(e) => setConfigEmpresa({ ...configEmpresa, cidade: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Estado
            </label>
            <input
              type="text"
              maxLength={2}
              value={configEmpresa.estado ?? ""}
              onChange={(e) => setConfigEmpresa({ ...configEmpresa, estado: e.target.value.toUpperCase() })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500"
            />
          </div>
        </div>

        <div className="mt-4">
          <button
            onClick={salvarConfigEmpresa}
            disabled={salvando}
            className="flex items-center gap-2 px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {salvando ? "Salvando..." : "Salvar Dados da Empresa"}
          </button>
        </div>
      </div>
    </>
  );
}
