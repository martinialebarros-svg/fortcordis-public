"use client";

import type { Dispatch, SetStateAction } from "react";
import { formatarValor, toMoneyInput, valorEmAbertoOS } from "../utilitarios";
import BaixaCredito from "@/components/financeiro/BaixaCredito";
import { descricaoFormaPagamentoConfig, normalizarCodigoFormaPagamento, type FormaPagamentoConfig } from "@/lib/agenda-shared-actions";
import { CheckCircle } from "lucide-react";
import type { OrdemServico, PagamentoRecebimentoItem } from "../tipos";

export interface ModalReceberOSProps {
  modalReceberOS: OrdemServico;
  carregandoSaldoCreditoClienteOS: boolean;
  erroSaldoCreditoClienteOS: string;
  saldoCreditoClienteOS: number;
  setBaixandoCredito: Dispatch<SetStateAction<boolean>>;
  setSaldoCreditoClienteOS: Dispatch<SetStateAction<number>>;
  setUsarCreditoClienteOS: Dispatch<SetStateAction<boolean>>;
  setValorCreditoUtilizadoOS: Dispatch<SetStateAction<string>>;
  pagamentosRecebimentoOS: PagamentoRecebimentoItem[];
  atualizarLinhaPagamentoOS: (id: string, campo: "forma_codigo" | "valor", valor: string) => void;
  formasPagamentoDisponiveis: FormaPagamentoConfig[];
  resumoPagamentoOS: { linhas: { forma: FormaPagamentoConfig | undefined; valor: number; taxa: number; liquido: number; id: string; forma_codigo: string; }[]; totalBruto: number; totalTaxa: number; totalLiquido: number; totalCoberto: number; valorOS: number; limiteCredito: number; creditoSolicitado: number; creditoUtilizado: number; excedente: number; faltante: number; };
  removerLinhaPagamentoOS: (id: string) => void;
  adicionarLinhaPagamentoOS: () => void;
  dataRecebimentoOS: string;
  setDataRecebimentoOS: Dispatch<SetStateAction<string>>;
  enviarReciboPdfWhatsAppAposRecebimento: boolean;
  setEnviarReciboPdfWhatsAppAposRecebimento: Dispatch<SetStateAction<boolean>>;
  usarCreditoClienteOS: boolean;
  valorCreditoUtilizadoOS: string;
  destinoCreditoExcedenteOS: "clinica" | "cliente" | "nenhum";
  setDestinoCreditoExcedenteOS: Dispatch<SetStateAction<"clinica" | "cliente" | "nenhum">>;
  baixandoCredito: boolean;
  setModalReceberOS: Dispatch<SetStateAction<OrdemServico | null>>;
  setCarregandoSaldoCreditoClienteOS: Dispatch<SetStateAction<boolean>>;
  setErroSaldoCreditoClienteOS: Dispatch<SetStateAction<string>>;
  confirmarRecebimentoOS: () => Promise<void>;
  carregandoFormasPagamento: boolean;
}

export default function ModalReceberOS({
  modalReceberOS,
  carregandoSaldoCreditoClienteOS,
  erroSaldoCreditoClienteOS,
  saldoCreditoClienteOS,
  setBaixandoCredito,
  setSaldoCreditoClienteOS,
  setUsarCreditoClienteOS,
  setValorCreditoUtilizadoOS,
  pagamentosRecebimentoOS,
  atualizarLinhaPagamentoOS,
  formasPagamentoDisponiveis,
  resumoPagamentoOS,
  removerLinhaPagamentoOS,
  adicionarLinhaPagamentoOS,
  dataRecebimentoOS,
  setDataRecebimentoOS,
  enviarReciboPdfWhatsAppAposRecebimento,
  setEnviarReciboPdfWhatsAppAposRecebimento,
  usarCreditoClienteOS,
  valorCreditoUtilizadoOS,
  destinoCreditoExcedenteOS,
  setDestinoCreditoExcedenteOS,
  baixandoCredito,
  setModalReceberOS,
  setCarregandoSaldoCreditoClienteOS,
  setErroSaldoCreditoClienteOS,
  confirmarRecebimentoOS,
  carregandoFormasPagamento,
}: ModalReceberOSProps) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-40 p-4">
      <div className="bg-white rounded-lg w-full max-w-md max-h-[90dvh] flex flex-col overflow-hidden">
        <div className="shrink-0 p-6 border-b">
        <h3 className="text-lg font-semibold text-gray-900">Receber Ordem de Servico</h3>
        <p className="text-sm text-gray-500 mt-1">
          OS {modalReceberOS.numero_os} - {modalReceberOS.paciente}
        </p>
      </div>
      
        <div className="min-h-0 flex-1 overflow-y-auto p-6 space-y-4">
          <div className="bg-gray-50 p-4 rounded-lg">
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Valor original:</span>
            <span className="font-medium">{formatarValor(modalReceberOS.valor_final)}</span>
          </div>
          {Number(modalReceberOS.valor_recebido || 0) > 0 && (
            <div className="flex justify-between text-sm mt-1">
              <span className="text-gray-600">Ja recebido:</span>
              <span className="font-medium">{formatarValor(Number(modalReceberOS.valor_recebido || 0))}</span>
            </div>
          )}
          <div className="flex justify-between text-sm mt-1">
            <span className="text-gray-600">Saldo em aberto:</span>
            <span className="font-semibold text-amber-800">{formatarValor(valorEmAbertoOS(modalReceberOS))}</span>
          </div>
          <div className="flex justify-between text-sm mt-1">
            <span className="text-gray-600">Clinica:</span>
            <span className="font-medium">{modalReceberOS.clinica}</span>
          </div>
          <div className="flex justify-between text-sm mt-1">
            <span className="text-gray-600">Servico:</span>
              <span className="font-medium">{modalReceberOS.servico}</span>
            </div>
          </div>
    
        {carregandoSaldoCreditoClienteOS && (
          <div className="rounded-lg border border-cyan-200 bg-cyan-50 px-3 py-2 text-xs text-cyan-800">
            Consultando credito ativo do cliente...
          </div>
        )}
        {!carregandoSaldoCreditoClienteOS && erroSaldoCreditoClienteOS && (
          <div className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-800">
            {erroSaldoCreditoClienteOS}
          </div>
        )}
        {!carregandoSaldoCreditoClienteOS && saldoCreditoClienteOS > 0 && (
          <div className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            Cliente com credito ativo: <strong>{formatarValor(saldoCreditoClienteOS)}</strong>. Avalie com o
            cliente se deseja usar esse saldo antes de confirmar o recebimento.
          </div>
        )}
    
        {modalReceberOS.responsavel_pagamento_tipo !== "veterinario" && <BaixaCredito
          onBusy={setBaixandoCredito}
          key={modalReceberOS.id}
          pacienteId={modalReceberOS.paciente_id}
          clinicaId={modalReceberOS.clinica_id}
          onSaldoCliente={(saldo) => {
            setSaldoCreditoClienteOS(Math.max(0, saldo));
            setUsarCreditoClienteOS(false);
            setValorCreditoUtilizadoOS("0.00");
          }}
        />}
    
          <div className="space-y-3">
            {pagamentosRecebimentoOS.map((pagamento, index) => (
              <div key={pagamento.id} className="rounded-lg border border-gray-200 p-3">
                <div className="mb-2 text-xs font-medium text-gray-500">Pagamento {index + 1}</div>
                <label className="block text-xs font-medium text-gray-600">Forma de pagamento</label>
                <select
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
                  min="0"
                  step="0.01"
                  value={pagamento.valor}
                  onChange={(event) => atualizarLinhaPagamentoOS(pagamento.id, "valor", event.target.value)}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
                <div className="mt-2 flex items-center justify-between text-xs text-gray-500">
                  <span>
                    Taxa estimada: {formatarValor(resumoPagamentoOS.linhas[index]?.taxa || 0)}
                  </span>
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
              className="text-sm font-medium text-blue-600 hover:text-blue-700"
            >
              + Adicionar forma de pagamento
            </button>
          </div>
    
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Data do Recebimento
            </label>
          <input
            type="date"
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
              disabled={resumoPagamentoOS.faltante > 0}
              onChange={(event) => setEnviarReciboPdfWhatsAppAposRecebimento(event.target.checked)}
              className="mt-0.5"
            />
            <span>
              Enviar o recibo em PDF pelo WhatsApp oficial após registrar
              <span className="mt-1 block text-xs font-normal text-green-800">
                O documento informa OS, data do atendimento, serviço, tutor e pet.
              </span>
            </span>
          </label>
          {resumoPagamentoOS.faltante > 0 && (
            <p className="mt-2 text-xs text-amber-800">
              O envio do recibo fica disponivel quando esta OS for integralmente quitada.
            </p>
          )}
        </div>
    
        {!carregandoSaldoCreditoClienteOS && saldoCreditoClienteOS > 0 && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
            <label className="flex items-center gap-2 text-sm font-medium text-amber-900">
              <input
                type="checkbox"
                checked={usarCreditoClienteOS}
                onChange={(event) => {
                  const checked = event.target.checked;
                  setUsarCreditoClienteOS(checked);
                  if (checked) {
                    const coberturaAtual = Math.max(
                      0,
                      Number(resumoPagamentoOS.valorOS || 0) - Number(resumoPagamentoOS.totalBruto || 0)
                    );
                    const sugestao = Math.min(
                      Number(saldoCreditoClienteOS || 0),
                      coberturaAtual > 0 ? coberturaAtual : Number(resumoPagamentoOS.valorOS || 0)
                    );
                    setValorCreditoUtilizadoOS(toMoneyInput(sugestao));
                  }
                }}
              />
              Usar credito do cliente neste recebimento
            </label>
            {usarCreditoClienteOS && (
              <div className="mt-2">
                <label className="block text-xs font-medium text-amber-900">Valor do credito a usar</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  max={Number(saldoCreditoClienteOS || 0)}
                  value={valorCreditoUtilizadoOS}
                  onChange={(event) => setValorCreditoUtilizadoOS(event.target.value)}
                  className="mt-1 w-full rounded-lg border border-amber-300 px-3 py-2 text-sm focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                />
                <div className="mt-1 text-xs text-amber-800">
                  Saldo disponivel: {formatarValor(saldoCreditoClienteOS)}.
                </div>
              </div>
            )}
          </div>
        )}
    
          {resumoPagamentoOS.excedente > 0 && modalReceberOS.responsavel_pagamento_tipo !== "veterinario" && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Excedente detectado. Destino do credito
              </label>
              <select
                value={destinoCreditoExcedenteOS}
                onChange={(event) =>
                  setDestinoCreditoExcedenteOS(event.target.value as "cliente" | "clinica" | "nenhum")
                }
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-green-500 focus:border-transparent"
              >
                <option value="cliente">Cliente</option>
                <option value="clinica">Clinica</option>
                <option value="nenhum">Nao gerar credito</option>
              </select>
            </div>
          )}
    
          <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-xs text-gray-700">
            <div className="flex justify-between">
            <span>Saldo em aberto</span>
              <strong>{formatarValor(resumoPagamentoOS.valorOS || 0)}</strong>
            </div>
            <div className="flex justify-between">
              <span>Total bruto informado</span>
              <strong>{formatarValor(resumoPagamentoOS.totalBruto || 0)}</strong>
            </div>
            <div className="mt-1 flex justify-between">
              <span>Credito aplicado</span>
              <strong>{formatarValor(resumoPagamentoOS.creditoUtilizado || 0)}</strong>
            </div>
            <div className="mt-1 flex justify-between">
              <span>Total coberto</span>
              <strong>{formatarValor(resumoPagamentoOS.totalCoberto || 0)}</strong>
            </div>
            <div className="mt-1 flex justify-between">
              <span>Total de taxas estimadas</span>
              <strong>{formatarValor(resumoPagamentoOS.totalTaxa || 0)}</strong>
            </div>
            {resumoPagamentoOS.faltante > 0 && (
              <p className="mt-2 rounded border border-amber-200 bg-amber-50 p-2 text-amber-800">
                Baixa parcial: permanecerao {formatarValor(resumoPagamentoOS.faltante)} em aberto nesta OS.
              </p>
            )}
            {resumoPagamentoOS.excedente > 0 && (
              <p className="mt-1 text-emerald-700">
                Excedente para credito: {formatarValor(resumoPagamentoOS.excedente)}.
              </p>
            )}
          </div>
        </div>
        
        <div className="shrink-0 p-6 border-t flex justify-end gap-3">
        <button
            disabled={baixandoCredito}
          onClick={() => {
            setModalReceberOS(null);
            setSaldoCreditoClienteOS(0);
            setCarregandoSaldoCreditoClienteOS(false);
            setErroSaldoCreditoClienteOS("");
            setUsarCreditoClienteOS(false);
            setValorCreditoUtilizadoOS("0.00");
            setEnviarReciboPdfWhatsAppAposRecebimento(false);
          }}
          className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg border"
        >
          Cancelar
        </button>
          <button
            onClick={confirmarRecebimentoOS}
              disabled={baixandoCredito || carregandoFormasPagamento || resumoPagamentoOS.totalCoberto <= 0}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-60"
          >
            <CheckCircle className="w-4 h-4" />
            {resumoPagamentoOS.faltante > 0 ? "Confirmar baixa parcial" : "Confirmar Recebimento"}
        </button>
      </div>
    </div>
    </div>
  );
}
