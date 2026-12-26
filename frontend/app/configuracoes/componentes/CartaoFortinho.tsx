"use client";

// Aba Empresa: cartão Fortinho.
// Antes ficava dentro de app/configuracoes/page.tsx; o texto do bloco e o mesmo.


import type { ConfiguracoesSistema } from "../tipos";
import type { Dispatch, SetStateAction } from "react";

type CartaoFortinhoProps = {
  configEmpresa: ConfiguracoesSistema;
  isAdmin: boolean;
  setConfigEmpresa: Dispatch<SetStateAction<ConfiguracoesSistema>>;
};

export default function CartaoFortinho({ configEmpresa, isAdmin, setConfigEmpresa }: CartaoFortinhoProps) {
  return (
    <>
      <div className="fc-settings-card">
        <h2 className="text-lg font-semibold mb-2">Fortinho</h2>
        <p className="text-sm text-gray-500 mb-4">
          Controle global do assistente Fortinho para todo o sistema.
        </p>
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="fortinho_habilitado"
            checked={configEmpresa.fortinho_habilitado}
            disabled={!isAdmin}
            onChange={(e) => setConfigEmpresa({ ...configEmpresa, fortinho_habilitado: e.target.checked })}
            className="w-4 h-4 text-teal-600 disabled:opacity-50"
          />
          <label htmlFor="fortinho_habilitado" className="text-sm text-gray-700">
            Ativar Fortinho no sistema
          </label>
        </div>
        {!isAdmin && (
          <p className="mt-3 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded px-3 py-2">
            Somente administradores podem ativar ou desativar o Fortinho.
          </p>
        )}
      </div>
    </>
  );
}
