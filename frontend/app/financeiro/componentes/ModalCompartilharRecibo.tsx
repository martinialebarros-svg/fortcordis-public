"use client";

import type { Dispatch, SetStateAction } from "react";
import { Mail, MessageCircle } from "lucide-react";
import type { CompartilhamentoReciboState } from "../tipos";

export interface ModalCompartilharReciboProps {
  modalCompartilharRecibo: CompartilhamentoReciboState;
  setModalCompartilharRecibo: Dispatch<SetStateAction<CompartilhamentoReciboState | null>>;
  enviandoCompartilhamentoRecibo: boolean;
  confirmarCompartilhamentoRecibo: () => Promise<void>;
}

export default function ModalCompartilharRecibo({
  modalCompartilharRecibo,
  setModalCompartilharRecibo,
  enviandoCompartilhamentoRecibo,
  confirmarCompartilhamentoRecibo,
}: ModalCompartilharReciboProps) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-40 p-4">
      <div className="bg-white rounded-lg w-full max-w-2xl">
        <div className="p-6 border-b">
          <h3 className="text-lg font-semibold text-gray-900">
            {modalCompartilharRecibo.canal === "email" ? "Revisar e-mail do recibo" : "Revisar mensagem do recibo"}
          </h3>
          <p className="text-sm text-gray-500 mt-1">
            {modalCompartilharRecibo.ids.length === 1
              ? `1 OS selecionada`
              : `${modalCompartilharRecibo.ids.length} OS selecionadas`}{" "}
            {modalCompartilharRecibo.agrupar ? "com recibo agrupado" : "com recibo individual"}
          </p>
        </div>
    
        <div className="p-6 space-y-4">
          {modalCompartilharRecibo.canal === "email" ? (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">E-mail de destino</label>
              <input
                type="email"
                value={modalCompartilharRecibo.email}
                onChange={(e) =>
                  setModalCompartilharRecibo((prev) =>
                    prev ? { ...prev, email: e.target.value } : prev
                  )
                }
                placeholder="destinatario@exemplo.com"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-green-500 focus:border-transparent"
              />
            </div>
          ) : (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">WhatsApp de destino</label>
              <input
                type="text"
                value={modalCompartilharRecibo.telefone}
                onChange={(e) =>
                  setModalCompartilharRecibo((prev) =>
                    prev ? { ...prev, telefone: e.target.value } : prev
                  )
                }
                placeholder="(85) 99999-9999"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-green-500 focus:border-transparent"
              />
            </div>
          )}
    
          {modalCompartilharRecibo.canal === "email" && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Assunto</label>
              <input
                type="text"
                value={modalCompartilharRecibo.assunto}
                onChange={(e) =>
                  setModalCompartilharRecibo((prev) =>
                    prev ? { ...prev, assunto: e.target.value } : prev
                  )
                }
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-green-500 focus:border-transparent"
              />
            </div>
          )}
    
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Mensagem</label>
            <textarea
              rows={10}
              value={modalCompartilharRecibo.mensagem}
              onChange={(e) =>
                setModalCompartilharRecibo((prev) =>
                  prev ? { ...prev, mensagem: e.target.value } : prev
                )
              }
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 focus:border-transparent"
            />
          </div>
    
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            O sistema tenta compartilhar o PDF automaticamente. Se o navegador nao permitir, ele baixa o arquivo e abre o {modalCompartilharRecibo.canal === "email" ? "e-mail" : "WhatsApp"} com essa mensagem para anexo manual.
          </div>
        </div>
    
        <div className="p-6 border-t flex justify-end gap-3">
          <button
            onClick={() => setModalCompartilharRecibo(null)}
            disabled={enviandoCompartilhamentoRecibo}
            className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg border disabled:opacity-60"
          >
            Cancelar
          </button>
          <button
            onClick={confirmarCompartilhamentoRecibo}
            disabled={enviandoCompartilhamentoRecibo}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-60 flex items-center gap-2"
          >
            {modalCompartilharRecibo.canal === "email" ? <Mail className="w-4 h-4" /> : <MessageCircle className="w-4 h-4" />}
            {enviandoCompartilhamentoRecibo ? "Preparando..." : modalCompartilharRecibo.canal === "email" ? "Abrir e-mail" : "Abrir WhatsApp"}
          </button>
        </div>
      </div>
    </div>
  );
}
