"use client";

// Aba Empresa: cartão Assinatura do Sistema.
// Antes ficava dentro de app/configuracoes/page.tsx; o texto do bloco e o mesmo.


import { Signature, Upload, Trash2 } from "lucide-react";
import type { ConfiguracoesSistema } from "../tipos";
import type { ChangeEvent, Dispatch, SetStateAction } from "react";

type CartaoAssinaturaSistemaProps = {
  previewAssinaturaSistema: string | null;
  handleUploadAssinaturaSistema: (e: ChangeEvent<HTMLInputElement>) => Promise<void>;
  removerAssinaturaSistema: () => Promise<void>;
  configEmpresa: ConfiguracoesSistema;
  setConfigEmpresa: Dispatch<SetStateAction<ConfiguracoesSistema>>;
};

export default function CartaoAssinaturaSistema({ previewAssinaturaSistema, handleUploadAssinaturaSistema, removerAssinaturaSistema, configEmpresa, setConfigEmpresa }: CartaoAssinaturaSistemaProps) {
  return (
    <>
      <div className="fc-settings-card">
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Signature className="w-5 h-5 text-teal-600" />
          Assinatura Padrão do Sistema
        </h2>

        <div className="flex items-center gap-6">
          <div className="w-40 h-24 bg-gray-100 rounded-lg flex items-center justify-center border-2 border-dashed border-gray-300 overflow-hidden">
            {previewAssinaturaSistema ? (
              <img src={previewAssinaturaSistema} alt="Assinatura" className="w-full h-full object-contain" />
            ) : (
              <span className="text-gray-400 text-sm">Sem assinatura</span>
            )}
          </div>

          <div className="space-y-3">
            <label className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 cursor-pointer">
              <Upload className="w-4 h-4" />
              Upload Assinatura
              <input
                type="file"
                accept="image/*"
                onChange={handleUploadAssinaturaSistema}
                className="hidden"
              />
            </label>

            {previewAssinaturaSistema && (
              <button
                onClick={removerAssinaturaSistema}
                className="flex items-center gap-2 px-4 py-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200"
              >
                <Trash2 className="w-4 h-4" />
                Remover
              </button>
            )}
          </div>
        </div>

        <p className="mt-3 text-sm text-gray-500">
          Esta assinatura será usada como padrão quando o usuário não tiver assinatura própria.
        </p>

        <div className="mt-4 flex items-center gap-2">
          <input
            type="checkbox"
            id="mostrar_assinatura"
            checked={configEmpresa.mostrar_assinatura}
            onChange={(e) => setConfigEmpresa({ ...configEmpresa, mostrar_assinatura: e.target.checked })}
            className="w-4 h-4 text-teal-600"
          />
          <label htmlFor="mostrar_assinatura" className="text-sm text-gray-700">
            Mostrar assinatura nos laudos
          </label>
        </div>
      </div>
    </>
  );
}
