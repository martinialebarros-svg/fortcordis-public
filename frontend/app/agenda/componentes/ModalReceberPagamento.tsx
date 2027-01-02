"use client";

// Janela de recebimento do pagamento do agendamento: formas, desconto, crédito do cliente e recibo.
// Antes ficava dentro de app/agenda/page.tsx; o texto do bloco e o mesmo.

import type { Dispatch, SetStateAction } from "react";
import { descricaoFormaPagamentoConfig, normalizarCodigoFormaPagamento, type FormaPagamentoConfig } from "@/lib/agenda-shared-actions";
import BaixaCredito from "@/components/financeiro/BaixaCredito";
import { ajustarPagamentoSugerido } from "@/lib/recebimento-desconto";
import { RefreshCw, Wallet } from "lucide-react";
import type { Agendamento, PagamentoRecebimentoItem } from "../tipos";
import { toMoneyInput, parseMoneyValue } from "../utilitarios";

export type ModalReceberPagamentoProps = {
  modalPagamentoAberto: boolean;
  agendamentoPagamentoId: number | null;
  carregandoSaldoCreditoPagamento: boolean;
  erroSaldoCreditoPagamento: string;
  saldoCreditoClientePagamento: number;
  formatarMoedaBRL: (valor: number) => string;
  pagamentosRecebimento: PagamentoRecebimentoItem[];
  atualizarLinhaPagamento: (id: string, campo: "forma_codigo" | "valor", valor: string) => void;
  formasPagamentoDisponiveis: FormaPagamentoConfig[];
  resumoPagamentoModal: { linhas: { forma: FormaPagamentoConfig | undefined; valor: number; taxaPercentual: number; taxaFixa: number; taxa: number; liquido: number; id: string; forma_codigo: string; }[]; totalBruto: number; totalTaxa: number; totalLiquido: number; totalCoberto: number; valorOsBruto: number; descontoAplicado: number; valorOs: number; limiteCredito: number; creditoSolicitado: number; creditoUtilizado: number; diferenca: number; excedente: number; faltante: number; };
  removerLinhaPagamento: (id: string) => void;
  adicionarLinhaPagamento: () => void;
  dataRecebimentoPagamento: string;
  setDataRecebimentoPagamento: Dispatch<SetStateAction<string>>;
  descontoPagamento: string;
  setPagamentosRecebimento: Dispatch<SetStateAction<PagamentoRecebimentoItem[]>>;
  setDescontoPagamento: Dispatch<SetStateAction<string>>;
  usarCreditoClientePagamento: boolean;
  setUsarCreditoClientePagamento: Dispatch<SetStateAction<boolean>>;
  setValorCreditoUtilizadoPagamento: Dispatch<SetStateAction<string>>;
  valorCreditoUtilizadoPagamento: string;
  enviarReciboPdfWhatsAppAposRecebimento: boolean;
  setEnviarReciboPdfWhatsAppAposRecebimento: Dispatch<SetStateAction<boolean>>;
  setBaixandoCredito: Dispatch<SetStateAction<boolean>>;
  agendamentoPagamentoAtual: Agendamento | null;
  setSaldoCreditoClientePagamento: Dispatch<SetStateAction<number>>;
  destinoCreditoExcedente: "cliente" | "clinica" | "nenhum";
  setDestinoCreditoExcedente: Dispatch<SetStateAction<"cliente" | "clinica" | "nenhum">>;
  baixandoCredito: boolean;
  setModalPagamentoAberto: Dispatch<SetStateAction<boolean>>;
  setAgendamentoPagamentoId: Dispatch<SetStateAction<number | null>>;
  setCarregandoSaldoCreditoPagamento: Dispatch<SetStateAction<boolean>>;
  setErroSaldoCreditoPagamento: Dispatch<SetStateAction<string>>;
  confirmarRecebimentoPagamento: () => Promise<void>;
  recebendoPagamentoId: number | null;
  carregandoFormasPagamento: boolean;
};

export default function ModalReceberPagamento({
  modalPagamentoAberto,
  agendamentoPagamentoId,
  carregandoSaldoCreditoPagamento,
  erroSaldoCreditoPagamento,
  saldoCreditoClientePagamento,
  formatarMoedaBRL,
  pagamentosRecebimento,
  atualizarLinhaPagamento,
  formasPagamentoDisponiveis,
  resumoPagamentoModal,
  removerLinhaPagamento,
  adicionarLinhaPagamento,
  dataRecebimentoPagamento,
  setDataRecebimentoPagamento,
  descontoPagamento,
  setPagamentosRecebimento,
  setDescontoPagamento,
  usarCreditoClientePagamento,
  setUsarCreditoClientePagamento,
  setValorCreditoUtilizadoPagamento,
  valorCreditoUtilizadoPagamento,
  enviarReciboPdfWhatsAppAposRecebimento,
  setEnviarReciboPdfWhatsAppAposRecebimento,
  setBaixandoCredito,
  agendamentoPagamentoAtual,
  setSaldoCreditoClientePagamento,
  destinoCreditoExcedente,
  setDestinoCreditoExcedente,
  baixandoCredito,
  setModalPagamentoAberto,
  setAgendamentoPagamentoId,
  setCarregandoSaldoCreditoPagamento,
  setErroSaldoCreditoPagamento,
  confirmarRecebimentoPagamento,
  recebendoPagamentoId,
  carregandoFormasPagamento,
}: ModalReceberPagamentoProps) {
  return (
    <>
      {modalPagamentoAberto && agendamentoPagamentoId !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="mx-4 max-h-[calc(100vh-2rem)] w-full max-w-md overflow-y-auto rounded-lg bg-white p-6">
            <h3 className="text-lg font-semibold text-gray-900">Receber pagamento</h3>
            <p className="mt-1 text-sm text-gray-600">
              Informe as formas de pagamento da OS vinculada ao agendamento.
            </p>

            {carregandoSaldoCreditoPagamento && (
              <div className="mt-3 rounded-lg border border-cyan-200 bg-cyan-50 px-3 py-2 text-xs text-cyan-800">
                Consultando credito ativo do cliente...
              </div>
            )}
            {!carregandoSaldoCreditoPagamento && erroSaldoCreditoPagamento && (
              <div className="mt-3 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                {erroSaldoCreditoPagamento}
              </div>
            )}
            {!carregandoSaldoCreditoPagamento && saldoCreditoClientePagamento > 0 && (
              <div className="mt-3 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                Cliente com credito ativo: <strong>{formatarMoedaBRL(saldoCreditoClientePagamento)}</strong>.
                Avalie com o cliente se deseja usar esse saldo antes de confirmar o recebimento.
              </div>
            )}

            <div className="mt-4 space-y-3">
              {pagamentosRecebimento.map((pagamento, index) => (
                <div key={pagamento.id} className="rounded-lg border border-gray-200 p-3">
                  <div className="mb-2 text-xs font-medium text-gray-500">Pagamento {index + 1}</div>
                  <label className="block text-xs font-medium text-gray-600">Forma de pagamento</label>
                  <select
                    value={pagamento.forma_codigo}
                    onChange={(event) => atualizarLinhaPagamento(pagamento.id, "forma_codigo", event.target.value)}
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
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
                    onChange={(event) => atualizarLinhaPagamento(pagamento.id, "valor", event.target.value)}
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                  <div className="mt-2 flex items-center justify-between text-xs text-gray-500">
                    <span>
                      Taxa estimada:{" "}
                      {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
                        resumoPagamentoModal.linhas[index]?.taxa || 0
                      )}
                    </span>
                    {pagamentosRecebimento.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removerLinhaPagamento(pagamento.id)}
                        className="text-red-600 hover:text-red-700"
                      >
                        Remover
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={adicionarLinhaPagamento}
              className="mt-3 text-sm font-medium text-blue-600 hover:text-blue-700"
            >
              + Adicionar forma de pagamento
            </button>

            <label className="mt-4 block text-sm font-medium text-gray-700">Data do recebimento</label>
            <input
              type="date"
              value={dataRecebimentoPagamento}
              onChange={(event) => setDataRecebimentoPagamento(event.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />

            <label className="mt-4 block text-sm font-medium text-gray-700">Desconto aplicado na OS</label>
            <input
              type="number"
              min="0"
              step="0.01"
              max={Math.max(0, Number(resumoPagamentoModal.valorOsBruto || 0))}
              value={descontoPagamento}
              onChange={(event) => {
                const desconto = Math.max(0, Math.min(parseMoneyValue(event.target.value), resumoPagamentoModal.valorOsBruto));
                setPagamentosRecebimento((prev) => ajustarPagamentoSugerido(
                  prev, resumoPagamentoModal.valorOs, resumoPagamentoModal.valorOsBruto - desconto, resumoPagamentoModal.creditoUtilizado
                ));
                setDescontoPagamento(event.target.value);
              }}
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
            <div className="mt-1 text-xs text-gray-500">
              Valor bruto da OS: {formatarMoedaBRL(Number(resumoPagamentoModal.valorOsBruto || 0))}. A sugestao de pagamento acompanha o desconto; confira o valor efetivamente recebido.
            </div>

            {!carregandoSaldoCreditoPagamento && saldoCreditoClientePagamento > 0 && (
              <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3">
                <label className="flex items-center gap-2 text-sm font-medium text-amber-900">
                  <input
                    type="checkbox"
                    checked={usarCreditoClientePagamento}
                    onChange={(event) => {
                      const checked = event.target.checked;
                      setUsarCreditoClientePagamento(checked);
                      if (checked) {
                        const coberturaAtual = Math.max(
                          0,
                          Number(resumoPagamentoModal.valorOs || 0) - Number(resumoPagamentoModal.totalBruto || 0)
                        );
                        const sugestao = Math.min(
                          Number(saldoCreditoClientePagamento || 0),
                          coberturaAtual > 0 ? coberturaAtual : Number(resumoPagamentoModal.valorOs || 0)
                        );
                        setValorCreditoUtilizadoPagamento(toMoneyInput(sugestao));
                      }
                    }}
                  />
                  Usar credito do cliente neste recebimento
                </label>
                {usarCreditoClientePagamento && (
                  <div className="mt-2">
                    <label className="block text-xs font-medium text-amber-900">Valor do credito a usar</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      max={Number(saldoCreditoClientePagamento || 0)}
                      value={valorCreditoUtilizadoPagamento}
                      onChange={(event) => setValorCreditoUtilizadoPagamento(event.target.value)}
                      className="mt-1 w-full rounded-lg border border-amber-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                    />
                    <div className="mt-1 text-xs text-amber-800">
                      Saldo disponivel: {formatarMoedaBRL(saldoCreditoClientePagamento)}.
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="mt-4 rounded-lg border border-green-200 bg-green-50 p-3">
              <label className="flex items-start gap-2 text-sm font-medium text-green-900">
                <input
                  type="checkbox"
                  checked={enviarReciboPdfWhatsAppAposRecebimento}
                  onChange={(event) => setEnviarReciboPdfWhatsAppAposRecebimento(event.target.checked)}
                  className="mt-0.5"
                />
                <span>
                  Enviar o recibo em PDF para a clinica pelo WhatsApp oficial apos registrar
                  <span className="mt-1 block text-xs font-normal text-green-800">
                    O documento informa OS, data do atendimento, servico, tutor e pet.
                  </span>
                </span>
              </label>
            </div>

            <BaixaCredito
              onBusy={setBaixandoCredito}
              key={agendamentoPagamentoAtual?.paciente_id}
              pacienteId={agendamentoPagamentoAtual?.paciente_id}
              clinicaId={agendamentoPagamentoAtual?.clinica_id}
              onSaldoCliente={(saldo) => {
                setSaldoCreditoClientePagamento(Math.max(0, saldo));
                setUsarCreditoClientePagamento(false);
                setValorCreditoUtilizadoPagamento("0.00");
              }}
            />

            {resumoPagamentoModal.excedente > 0 && (
              <>
                <label className="mt-4 block text-sm font-medium text-gray-700">
                  Excedente detectado. Destino do credito
                </label>
                <select
                  value={destinoCreditoExcedente}
                  onChange={(event) =>
                    setDestinoCreditoExcedente(event.target.value as "cliente" | "clinica" | "nenhum")
                  }
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                >
                  <option value="cliente">Cliente</option>
                  <option value="clinica">Clinica</option>
                  <option value="nenhum">Nao gerar credito</option>
                </select>
              </>
            )}

            <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-3 text-xs text-gray-700">
              <div className="flex justify-between">
                <span>Valor bruto da OS</span>
                <strong>
                  {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
                    resumoPagamentoModal.valorOsBruto || 0
                  )}
                </strong>
              </div>
              <div className="mt-1 flex justify-between">
                <span>Desconto aplicado</span>
                <strong>
                  {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
                    resumoPagamentoModal.descontoAplicado || 0
                  )}
                </strong>
              </div>
              <div className="mt-1 flex justify-between">
                <span>Valor liquido da OS</span>
                <strong>
                  {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
                    resumoPagamentoModal.valorOs || 0
                  )}
                </strong>
              </div>
              <div className="mt-1 flex justify-between">
                <span>Total bruto informado</span>
                <strong>
                  {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
                    resumoPagamentoModal.totalBruto || 0
                  )}
                </strong>
              </div>
              <div className="mt-1 flex justify-between">
                <span>Credito aplicado</span>
                <strong>
                  {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
                    resumoPagamentoModal.creditoUtilizado || 0
                  )}
                </strong>
              </div>
              <div className="mt-1 flex justify-between">
                <span>Total coberto</span>
                <strong>
                  {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
                    resumoPagamentoModal.totalCoberto || 0
                  )}
                </strong>
              </div>
              <div className="mt-1 flex justify-between">
                <span>Total de taxas estimadas</span>
                <strong>
                  {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
                    resumoPagamentoModal.totalTaxa || 0
                  )}
                </strong>
              </div>
              {resumoPagamentoModal.faltante > 0 && (
                <div className="mt-1 text-red-700">
                  Falta cobrir{" "}
                  {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
                    resumoPagamentoModal.faltante
                  )}
                  .
                </div>
              )}
              {resumoPagamentoModal.excedente > 0 && (
                <div className="mt-1 text-emerald-700">
                  Excedente para credito:{" "}
                  {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
                    resumoPagamentoModal.excedente
                  )}
                  .
                </div>
              )}
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                disabled={baixandoCredito}
                type="button"
                onClick={() => {
                  setModalPagamentoAberto(false);
                  setAgendamentoPagamentoId(null);
                  setSaldoCreditoClientePagamento(0);
                  setCarregandoSaldoCreditoPagamento(false);
                  setErroSaldoCreditoPagamento("");
                  setUsarCreditoClientePagamento(false);
                  setValorCreditoUtilizadoPagamento("0.00");
                  setDescontoPagamento("0.00");
                  setEnviarReciboPdfWhatsAppAposRecebimento(false);
                }}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmarRecebimentoPagamento}
                disabled={
                  recebendoPagamentoId === agendamentoPagamentoId ||
                  baixandoCredito ||
                  carregandoFormasPagamento ||
                  resumoPagamentoModal.faltante > 0
                }
                className="inline-flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {recebendoPagamentoId === agendamentoPagamentoId ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : (
                  <Wallet className="h-4 w-4" />
                )}
                Confirmar recebimento
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
