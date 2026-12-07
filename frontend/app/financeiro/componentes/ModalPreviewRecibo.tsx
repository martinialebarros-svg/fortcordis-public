"use client";

import { Download, FileText } from "lucide-react";
import ReciboPdfPreview from "../componentes/ReciboPdfPreview";
import type { PreviewReciboState } from "../tipos";

export interface ModalPreviewReciboProps {
  previewRecibo: PreviewReciboState;
  abrirPreviewReciboNovaAba: () => void;
  baixarReciboOSPDF: (ids: number[], agrupar: boolean) => Promise<void>;
  fecharPreviewRecibo: () => void;
}

export default function ModalPreviewRecibo({
  previewRecibo,
  abrirPreviewReciboNovaAba,
  baixarReciboOSPDF,
  fecharPreviewRecibo,
}: ModalPreviewReciboProps) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-40 p-4">
      <div className="bg-white rounded-lg w-full max-w-6xl h-[90vh] flex flex-col overflow-hidden">
        <div className="p-4 border-b flex items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">{previewRecibo.titulo}</h3>
            <p className="text-sm text-gray-500">{previewRecibo.filename}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={abrirPreviewReciboNovaAba}
              className="px-3 py-1.5 text-sm bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 rounded-lg flex items-center gap-1"
            >
              <FileText className="w-4 h-4" />
              Abrir em nova aba
            </button>
            <button
              onClick={() => baixarReciboOSPDF(previewRecibo.ids, previewRecibo.agrupar)}
              className="px-3 py-1.5 text-sm bg-blue-100 text-blue-700 hover:bg-blue-200 rounded-lg flex items-center gap-1"
            >
              <Download className="w-4 h-4" />
              Baixar PDF
            </button>
            <button
              onClick={fecharPreviewRecibo}
              className="px-3 py-1.5 text-sm border rounded-lg text-gray-700 hover:bg-gray-50"
            >
              Fechar
            </button>
          </div>
        </div>
        <div className="flex-1 min-h-0">
          <ReciboPdfPreview blob={previewRecibo.blob} titulo={previewRecibo.filename} />
        </div>
      </div>
    </div>
  );
}
