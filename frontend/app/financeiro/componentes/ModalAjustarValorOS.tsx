"use client";

import type { Dispatch, SetStateAction } from "react";
import { formatarValor } from "../utilitarios";
import type { OrdemServico } from "../tipos";

export interface ModalAjustarValorOSProps {
  modalAjustarValorOS: OrdemServico;
  carregandoAjusteOS: boolean;
  novoValorFinalOS: string;
  setNovoValorFinalOS: Dispatch<SetStateAction<string>>;
  setErroAjusteOS: Dispatch<SetStateAction<string>>;
  ajusteOSConferido: boolean;
  salvandoAjusteOS: boolean;
  novoValorParaPrevia: number | null;
  motivoAjusteOS: string;
  setMotivoAjusteOS: Dispatch<SetStateAction<string>>;
  erroAjusteOS: string;
  abrirAjusteValorOS: (os: OrdemServico) => Promise<void>;
  fecharAjusteValorOS: () => void;
  confirmarAjusteValorOS: () => Promise<void>;
}

export default function ModalAjustarValorOS({
  modalAjustarValorOS,
  carregandoAjusteOS,
  novoValorFinalOS,
  setNovoValorFinalOS,
  setErroAjusteOS,
  ajusteOSConferido,
  salvandoAjusteOS,
  novoValorParaPrevia,
  motivoAjusteOS,
  setMotivoAjusteOS,
  erroAjusteOS,
  abrirAjusteValorOS,
  fecharAjusteValorOS,
  confirmarAjusteValorOS,
}: ModalAjustarValorOSProps) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black bg-opacity-50 p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="titulo-ajuste-valor-os" className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg bg-white">
        <div className="border-b p-6">
          <h3 id="titulo-ajuste-valor-os" className="text-lg font-semibold text-gray-900">Ajustar valor da OS</h3>
          <p className="mt-1 text-sm text-gray-500">
            OS #{modalAjustarValorOS.numero_os} - {modalAjustarValorOS.paciente || "Paciente nao informado"}
          </p>
        </div>
    
        <div className="space-y-4 p-6">
          {carregandoAjusteOS ? (
            <p role="status" className="text-sm text-gray-600">Conferindo o valor e a situação atual da OS...</p>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-3 rounded-lg border border-gray-200 bg-gray-50 p-4 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-gray-600">Valor final atual</p>
                  <p className="font-semibold text-gray-900">{formatarValor(Number(modalAjustarValorOS.valor_final || 0))}</p>
                </div>
                <div>
                  <p className="text-gray-600">Desconto existente, mantido</p>
                  <p className="font-semibold text-gray-900">{formatarValor(Number(modalAjustarValorOS.desconto || 0))}</p>
                </div>
              </div>
    
              <div>
                <label htmlFor="novo-valor-final-os" className="mb-1 block text-sm font-medium text-gray-700">Novo valor final (R$)</label>
                <input
                  id="novo-valor-final-os"
                  type="text"
                  inputMode="decimal"
                  value={novoValorFinalOS}
                  onChange={(event) => { setNovoValorFinalOS(event.target.value); setErroAjusteOS(""); }}
                  placeholder="0,00"
                  disabled={!ajusteOSConferido || salvandoAjusteOS}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-amber-500 focus:ring-2 focus:ring-amber-500 disabled:bg-gray-100"
                />
                <p className="mt-1 text-xs text-gray-500">Informe um valor maior que zero, com até duas casas decimais.</p>
              </div>
    
              {novoValorParaPrevia !== null && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
                  <p>O valor final passará de <strong>{formatarValor(Number(modalAjustarValorOS.valor_final || 0))}</strong> para <strong>{formatarValor(novoValorParaPrevia)}</strong>.</p>
                  <p className="mt-1">Desconto mantido: {formatarValor(Number(modalAjustarValorOS.desconto || 0))}. Valor do serviço resultante: {formatarValor(novoValorParaPrevia + Number(modalAjustarValorOS.desconto || 0))}.</p>
                </div>
              )}
    
              <div>
                <label htmlFor="motivo-ajuste-os" className="mb-1 block text-sm font-medium text-gray-700">Motivo do ajuste</label>
                <textarea
                  id="motivo-ajuste-os"
                  rows={3}
                  maxLength={500}
                  value={motivoAjusteOS}
                  onChange={(event) => { setMotivoAjusteOS(event.target.value); setErroAjusteOS(""); }}
                  disabled={!ajusteOSConferido || salvandoAjusteOS}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-amber-500 focus:ring-2 focus:ring-amber-500 disabled:bg-gray-100"
                />
                <p className="mt-1 text-xs text-gray-500">O motivo será registrado na auditoria da OS. {motivoAjusteOS.length}/500 caracteres.</p>
              </div>
            </>
          )}
    
          {erroAjusteOS && (
            <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
              <p>{erroAjusteOS}</p>
              {erroAjusteOS.includes("mudou desde a conferencia") && (
                <button type="button" onClick={() => void abrirAjusteValorOS(modalAjustarValorOS)} className="mt-2 font-semibold underline">
                  Recarregar OS
                </button>
              )}
            </div>
          )}
        </div>
    
        <div className="flex justify-end gap-3 border-t p-6">
          <button type="button" onClick={fecharAjusteValorOS} disabled={salvandoAjusteOS} className="rounded-lg border px-4 py-2 text-gray-700 hover:bg-gray-100 disabled:opacity-60">
            Cancelar
          </button>
          <button type="button" onClick={() => void confirmarAjusteValorOS()} disabled={!ajusteOSConferido || carregandoAjusteOS || salvandoAjusteOS} className="rounded-lg bg-amber-600 px-4 py-2 text-white hover:bg-amber-700 disabled:opacity-60">
            {salvandoAjusteOS ? "Salvando..." : "Confirmar ajuste"}
          </button>
        </div>
      </div>
    </div>
  );
}
