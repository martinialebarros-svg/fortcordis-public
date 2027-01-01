"use client";

// Aba Empresa: cartão Texto do Rodapé.
// Antes ficava dentro de app/configuracoes/page.tsx; o texto do bloco e o mesmo.


import type { ConfiguracoesSistema } from "../tipos";
import type { Dispatch, SetStateAction } from "react";

type CartaoTextoRodapeProps = {
  configEmpresa: ConfiguracoesSistema;
  setConfigEmpresa: Dispatch<SetStateAction<ConfiguracoesSistema>>;
};

export default function CartaoTextoRodape({ configEmpresa, setConfigEmpresa }: CartaoTextoRodapeProps) {
  return (
    <>
      <div className="fc-settings-card">
        <h2 className="text-lg font-semibold mb-4">Texto do Rodapé do Laudo</h2>
        <textarea
          value={configEmpresa.texto_rodape_laudo ?? ""}
          onChange={(e) => setConfigEmpresa({ ...configEmpresa, texto_rodape_laudo: e.target.value })}
          rows={2}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500"
        />
      </div>
    </>
  );
}
