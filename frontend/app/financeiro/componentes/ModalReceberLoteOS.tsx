"use client";

import type { Dispatch, SetStateAction } from "react";
import { formatarValor, valorEmAbertoOS } from "../utilitarios";
import { descricaoFormaPagamentoConfig, normalizarCodigoFormaPagamento, type FormaPagamentoConfig } from "@/lib/agenda-shared-actions";
import { CheckCircle } from "lucide-react";
import type { OrdemServico, PagamentoRecebimentoItem } from "../tipos";

export interface ModalReceberLoteOSProps {
  ordensRecebimentoLote: OrdemServico[];
  recebendoLoteOS: boolean;
  loteExigeRevisao: boolean;
  resumoPagamentoLoteOS: { linhas: { forma: FormaPagamentoConfig | undefined; valor: number; taxa: number; liquido: number; id: string; forma_codigo: string; }[]; totalBruto: number; totalTaxa: number; totalLiquido: number; totalCoberto: number; valorOS: number; excedente: number; faltante: number; };
  pagamentosRecebimentoOS: PagamentoRecebimentoItem[];
  atualizarLinhaPagamentoOS: (id: string, campo: "forma_codigo" | "valor", valor: string) => void;
  formasPagamentoDisponiveis: FormaPagamentoConfig[];
  removerLinhaPagamentoOS: (id: string) => void;
  adicionarLinhaPagamentoOS: () => void;
  dataRecebimentoOS: string;
  setDataRecebimentoOS: Dispatch<SetStateAction<string>>;
  enviarReciboPdfWhatsAppAposRecebimento: boolean;
  permiteReciboWhatsAppLote: boolean;
  setEnviarReciboPdfWhatsAppAposRecebimento: Dispatch<SetStateAction<boolean>>;
  recebimentoLoteMesmoDestinatario: boolean;
  erroRecebimentoLoteOS: string;
  setModalReceberLoteOS: Dispatch<SetStateAction<OrdemServico[] | null>>;
  setErroRecebimentoLoteOS: Dispatch<SetStateAction<string>>;
  setOsSelecionadasBaixa: Dispatch<SetStateAction<number[]>>;
  setLoteExigeRevisao: Dispatch<SetStateAction<boolean>>;
  setPagamentosRecebimentoOS: Dispatch<SetStateAction<PagamentoRecebimentoItem[]>>;
  confirmarRecebimentoLoteOS: () => Promise<void>;
}

export default function ModalReceberLoteOS({
  ordensRecebimentoLote,
  recebendoLoteOS,
  loteExigeRevisao,
  resumoPagamentoLoteOS,
  pagamentosRecebimentoOS,
  atualizarLinhaPagamentoOS,
  formasPagamentoDisponiveis,
  removerLinhaPagamentoOS,
  adicionarLinhaPagamentoOS,
  dataRecebimentoOS,
  setDataRecebimentoOS,
  enviarReciboPdfWhatsAppAposRecebimento,
  permiteReciboWhatsAppLote,
  setEnviarReciboPdfWhatsAppAposRecebimento,
  recebimentoLoteMesmoDestinatario,
  erroRecebimentoLoteOS,
  setModalReceberLoteOS,
  setErroRecebimentoLoteOS,
  setOsSelecionadasBaixa,
  setLoteExigeRevisao,
  setPagamentosRecebimentoOS,
  confirmarRecebimentoLoteOS,
}: ModalReceberLoteOSProps) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-40 p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="receber-lote-titulo" className="bg-white rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b">
          <h3 id="receber-lote-titulo" className="text-lg font-semibold text-gray-900">Receber OS em lote</h3>
          <p className="text-sm text-gray-500 mt-1">
            {ordensRecebimentoLote.length} OS selecionada(s) para este lote
            <span className="block">O valor pode quitar todo ou parte do saldo.</span>
          </p>
        </div>
    
        <fieldset disabled={recebendoLoteOS || loteExigeRevisao} className="p-6 space-y-4 min-w-0">
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
            <div className="flex justify-between text-sm">
              <span className="text-amber-900">Total das OS selecionadas</span>
              <span className="font-semibold text-amber-950">{formatarValor(resumoPagamentoLoteOS.valorOS)}</span>
            </div>
            <div className="mt-2 max-h-32 overflow-auto text-xs text-amber-900">
              {ordensRecebimentoLote.map((os) => (
                <div key={os.id} className="flex justify-between gap-3 py-0.5">
                  <span>
                    OS {os.numero_os} - {os.paciente || "Paciente nao informado"}
                  </span>
                  <span className="font-medium">{formatarValor(valorEmAbertoOS(os))}</span>
                </div>
              ))}
            </div>
          </div>
    
          <div className="space-y-3">
            {pagamentosRecebimentoOS.map((pagamento, index) => (
              <div key={pagamento.id} className="rounded-lg border border-gray-200 p-3">
                <div className="mb-2 text-xs font-medium text-gray-500">Pagamento {index + 1}</div>
                <label className="block text-xs font-medium text-gray-600">Forma de pagamento</label>
                <select
                  aria-label={`Forma do pagamento ${index + 1}`}
                  value={pagamento.forma_codigo}
                  onChange={(event) => atualizarLinhaPagamentoOS(pagamento.id, "forma_codigo", event.target.value)}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 focus:border-transparent"
                >
                  {formasPagamentoDisponiveis.map((forma) => {
                    const codigo = normalizarCodigoFormaPagamento(forma.codigo);
                    return (
                      <option key={`${codigo}-${forma.id ?? "fallback"}`} value={codigo}>
                        {descricaoFormaPagamentoConfig(forma)}
                      </option>
                    );
                  })}
                </select>
                <label className="mt-2 block text-xs font-medium text-gray-600">Valor</label>
                <input
                  type="number"
                  aria-label={`Valor do pagamento ${index + 1}`}
                  min="0"
                  step="0.01"
                  value={pagamento.valor}
                  onChange={(event) => atualizarLinhaPagamentoOS(pagamento.id, "valor", event.target.value)}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
                <div className="mt-2 flex items-center justify-between text-xs text-gray-500">
                  <span>Taxa estimada: {formatarValor(resumoPagamentoLoteOS.linhas[index]?.taxa || 0)}</span>
                  {pagamentosRecebimentoOS.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removerLinhaPagamentoOS(pagamento.id)}
                      className="text-red-600 hover:text-red-700"
                    >
                      Remover
                    </button>
                  )}
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={adicionarLinhaPagamentoOS}
              disabled={pagamentosRecebimentoOS.length >= 20}
              className="text-sm font-medium text-blue-600 hover:text-blue-700"
            >
              + Adicionar forma de pagamento
            </button>
          </div>
    
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Data do Recebimento</label>
            <input
              type="date"
              aria-label="Data do Recebimento"
              value={dataRecebimentoOS}
              onChange={(e) => setDataRecebimentoOS(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-green-500 focus:border-transparent"
            />
          </div>
    
          <div className="rounded-lg border border-green-200 bg-green-50 p-3">
            <label className="flex items-start gap-2 text-sm font-medium text-green-900">
              <input
                type="checkbox"
                checked={enviarReciboPdfWhatsAppAposRecebimento}
                disabled={!permiteReciboWhatsAppLote || resumoPagamentoLoteOS.faltante > 0}
                onChange={(event) => setEnviarReciboPdfWhatsAppAposRecebimento(event.target.checked)}
                className="mt-0.5"
              />
              <span>
                Enviar um recibo PDF consolidado pelo WhatsApp oficial após a baixa
                <span className="mt-1 block text-xs font-normal text-green-800">
                  O PDF detalha OS, data do atendimento, serviço, tutor e pet.
                </span>
              </span>
            </label>
            {!recebimentoLoteMesmoDestinatario && (
              <p className="mt-2 text-xs text-amber-800">
                Para enviar um único recibo, selecione somente OS do mesmo destinatário.
              </p>
            )}
            {resumoPagamentoLoteOS.faltante > 0 && (
              <p className="mt-2 text-xs text-amber-800">
                O recibo consolidado pelo WhatsApp fica disponivel quando as OS forem integralmente quitadas.
              </p>
            )}
            {ordensRecebimentoLote.length > 20 && (
              <p className="mt-2 text-xs text-amber-800">
                O envio de recibo consolidado pelo WhatsApp permite no maximo 20 OS por vez.
              </p>
            )}
          </div>
    
          <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-xs text-gray-700">
            <div className="flex justify-between">
              <span>Saldo em aberto selecionado</span>
              <strong>{formatarValor(resumoPagamentoLoteOS.valorOS || 0)}</strong>
            </div>
            <div className="mt-1 flex justify-between">
              <span>Total informado</span>
              <strong>{formatarValor(resumoPagamentoLoteOS.totalBruto || 0)}</strong>
            </div>
            <div className="mt-1 flex justify-between">
              <span>Total de taxas estimadas</span>
              <strong>{formatarValor(resumoPagamentoLoteOS.totalTaxa || 0)}</strong>
            </div>
            {resumoPagamentoLoteOS.faltante > 0 && (
              <p className="mt-2 rounded border border-amber-200 bg-amber-50 p-2 text-amber-800">
                Baixa parcial: permanecerao {formatarValor(resumoPagamentoLoteOS.faltante)} em aberto. O valor sera aplicado primeiro nas OS mais antigas.
              </p>
            )}
            {resumoPagamentoLoteOS.excedente > 0 && (
              <p className="mt-1 text-red-700">
                Valor informado excede o total em {formatarValor(resumoPagamentoLoteOS.excedente)}.
              </p>
            )}
          </div>
        </fieldset>
    
        <div className="sticky bottom-0 z-10 bg-white p-6 border-t">
          {erroRecebimentoLoteOS && (
            <p role="alert" className="mb-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
              {erroRecebimentoLoteOS}
            </p>
          )}
          <div className="flex justify-end gap-3">
            <button
              onClick={() => {
                setModalReceberLoteOS(null);
                setErroRecebimentoLoteOS("");
                if (loteExigeRevisao) setOsSelecionadasBaixa([]);
                setLoteExigeRevisao(false);
                setPagamentosRecebimentoOS([]);
                setEnviarReciboPdfWhatsAppAposRecebimento(false);
              }}
              disabled={recebendoLoteOS}
              className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg border disabled:opacity-60"
            >
              {loteExigeRevisao ? "Fechar e revisar selecao" : "Cancelar"}
            </button>
            <button
              onClick={confirmarRecebimentoLoteOS}
              disabled={
                recebendoLoteOS ||
                loteExigeRevisao ||
                resumoPagamentoLoteOS.excedente > 0 ||
                resumoPagamentoLoteOS.totalBruto <= 0 ||
                ordensRecebimentoLote.length === 0
              }
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-60"
            >
              <CheckCircle className="w-4 h-4" />
              {recebendoLoteOS
                ? "Recebendo..."
                : resumoPagamentoLoteOS.faltante > 0
                  ? "Confirmar baixa parcial"
                  : "Confirmar baixa em lote"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
