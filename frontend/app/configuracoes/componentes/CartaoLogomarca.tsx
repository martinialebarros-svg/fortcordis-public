"use client";

// Aba Empresa: cartão Logomarca.
// Antes ficava dentro de app/configuracoes/page.tsx; o texto do bloco e o mesmo.


import { Image as ImageIcon, Upload, Trash2 } from "lucide-react";
import type { ConfiguracoesSistema } from "../tipos";
import type { ChangeEvent, Dispatch, SetStateAction } from "react";

type CartaoLogomarcaProps = {
  previewLogo: string | null;
  handleUploadLogo: (e: ChangeEvent<HTMLInputElement>) => Promise<void>;
  removerLogo: () => Promise<void>;
  configEmpresa: ConfiguracoesSistema;
  setConfigEmpresa: Dispatch<SetStateAction<ConfiguracoesSistema>>;
};

export default function CartaoLogomarca({ previewLogo, handleUploadLogo, removerLogo, configEmpresa, setConfigEmpresa }: CartaoLogomarcaProps) {
  return (
    <>
      <div className="fc-settings-card">
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <ImageIcon className="w-5 h-5 text-teal-600" />
          Logomarca
        </h2>

        <div className="flex items-center gap-6">
          <div className="w-40 h-32 bg-gray-100 rounded-lg flex items-center justify-center border-2 border-dashed border-gray-300 overflow-hidden">
            {previewLogo ? (
              <img src={previewLogo} alt="Logomarca" className="w-full h-full object-contain" />
            ) : (
              <span className="text-gray-400 text-sm">Sem logomarca</span>
            )}
          </div>

          <div className="space-y-3">
            <label className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 cursor-pointer">
              <Upload className="w-4 h-4" />
              Upload Logomarca
              <input
                type="file"
                accept="image/*"
                onChange={handleUploadLogo}
                className="hidden"
              />
            </label>

            {previewLogo && (
              <button
                onClick={removerLogo}
                className="flex items-center gap-2 px-4 py-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200"
              >
                <Trash2 className="w-4 h-4" />
                Remover
              </button>
            )}
          </div>
        </div>

        <div className="mt-4 flex items-center gap-2">
          <input
            type="checkbox"
            id="mostrar_logomarca"
            checked={configEmpresa.mostrar_logomarca}
            onChange={(e) => setConfigEmpresa({ ...configEmpresa, mostrar_logomarca: e.target.checked })}
            className="w-4 h-4 text-teal-600"
          />
          <label htmlFor="mostrar_logomarca" className="text-sm text-gray-700">
            Mostrar logomarca nos laudos
          </label>
        </div>
      </div>
    </>
  );
}
