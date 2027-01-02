"use client";

// Visão em lista: um cartão por agendamento, com as ações de cada um.
// Antes ficava dentro de app/agenda/page.tsx; o texto do bloco e o mesmo.

import type { Dispatch, SetStateAction } from "react";
import { TIPO_LAUDO_ECOCARDIOGRAMA, TIPO_LAUDO_ELETROCARDIOGRAMA, TIPO_LAUDO_PRESSAO_ARTERIAL } from "@/lib/laudos";
import { obterOrigemAtendimentoMeta, obterTituloAgendamentoPorOrigem, type AgendaStatus, obterAcoesStatusPorFluxo, obterProximosStatus, osEstaPaga } from "@/lib/agenda-shared-actions";
import { podeReabilitarReserva } from "@/lib/agenda-reabilitar-reserva";
import { montarGoogleMapsDestinoLocal, montarWazeDestinoLocal, type WazeDestinoLocal } from "@/lib/waze";
import { Calendar, Clock, User, Building, Plus, RefreshCw, Trash2, CheckCircle2, AlertCircle, ChevronDown, FileText, Download, Stethoscope, Undo2, MapPin, Wallet, TimerReset } from "lucide-react";
import EquipeAgendamento from "../EquipeAgendamento";
import type { Agendamento, LaudoVinculado, OrdemServicoResumo, ClinicaEndereco } from "../tipos";
import { obterEstadoPrazoReserva } from "../utilitarios";

export type ListaAgendamentosProps = {
  agendamentosFiltrados: Agendamento[];
  busca: string;
  setAgendamentoEditando: Dispatch<SetStateAction<Agendamento | null>>;
  setSlotSelecionado: Dispatch<SetStateAction<{ data: string; hora: string; } | null>>;
  setModalAberto: Dispatch<SetStateAction<boolean>>;
  getStatusIcon: (status: string) => any;
  obterUltimoLaudoVinculado: (agendamentoId: number) => LaudoVinculado | undefined;
  podeBaixarLaudo: (status?: string | undefined) => boolean;
  obterLaudoVinculado: (agendamentoId: number, tipo: string) => LaudoVinculado;
  ordensServicoPorAgendamento: Record<number, OrdemServicoResumo>;
  tutoresEndereco: Record<number, ClinicaEndereco>;
  clinicasEndereco: Record<number, ClinicaEndereco>;
  agoraReservas: number;
  setClienteModalAlvo: Dispatch<SetStateAction<{ pacienteId?: number | undefined; tutorId?: number | undefined; } | null>>;
  getStatusColor: (status: string) => string;
  formatarDataHoraAgendamento: (ag: Agendamento) => string;
  abrirModalReabilitarReserva: (agendamento: Agendamento) => void;
  reabilitandoReservaId: number | null;
  atualizarStatus: (id: number, novoStatus: AgendaStatus, tipoHorarioParam?: "comercial" | "plantao" | undefined) => Promise<void>;
  atualizandoStatus: number | null;
  abrirRecebimentoPagamentoModal: (agendamentoId: number) => void;
  recebendoPagamentoId: number | null;
  abrirFluxoAtendimento: (ag: Agendamento) => void;
  abrirWazeParaDestino: (destinoLocal: WazeDestinoLocal | null | undefined, nomeDestino?: string | null | undefined) => void;
  abrirGoogleMapsParaDestino: (destinoLocal: WazeDestinoLocal | null | undefined, nomeDestino?: string | null | undefined) => void;
  abrirFluxoLaudo: (ag: Agendamento, tipo: string) => void;
  baixarLaudoPdf: (ag: Agendamento) => Promise<void>;
  setConfirmando: Dispatch<SetStateAction<{ id: number; acao: string; } | null>>;
};

export default function ListaAgendamentos({
  agendamentosFiltrados,
  busca,
  setAgendamentoEditando,
  setSlotSelecionado,
  setModalAberto,
  getStatusIcon,
  obterUltimoLaudoVinculado,
  podeBaixarLaudo,
  obterLaudoVinculado,
  ordensServicoPorAgendamento,
  tutoresEndereco,
  clinicasEndereco,
  agoraReservas,
  setClienteModalAlvo,
  getStatusColor,
  formatarDataHoraAgendamento,
  abrirModalReabilitarReserva,
  reabilitandoReservaId,
  atualizarStatus,
  atualizandoStatus,
  abrirRecebimentoPagamentoModal,
  recebendoPagamentoId,
  abrirFluxoAtendimento,
  abrirWazeParaDestino,
  abrirGoogleMapsParaDestino,
  abrirFluxoLaudo,
  baixarLaudoPdf,
  setConfirmando,
}: ListaAgendamentosProps) {
  return (
    <>
      <div className="fc-agenda-list">
        {agendamentosFiltrados.length === 0 ? (
          <div className="fc-agenda-empty">
            <div className="fc-agenda-empty-icon">
              <Calendar className="h-6 w-6" />
            </div>
            <span>Agenda em repouso</span>
            <p>
              {busca ? "Nenhum agendamento encontrado para a busca" : "Nenhum agendamento para esta data"}
            </p>
            <button
              onClick={() => { setAgendamentoEditando(null); setSlotSelecionado(null); setModalAberto(true); }}
              className="fc-agenda-button-primary mt-5"
            >
              <Plus className="h-4 w-4" />
              Criar Agendamento
            </button>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {agendamentosFiltrados.map((ag) => {
              const StatusIcon = getStatusIcon(ag.status);
              const proximosStatus = obterProximosStatus(ag.status);
              const acoesStatus = obterAcoesStatusPorFluxo(ag.status);
              const laudoVinculado = obterUltimoLaudoVinculado(ag.id);
              const laudoPronto = podeBaixarLaudo(laudoVinculado?.status);
              const laudoEco = obterLaudoVinculado(ag.id, TIPO_LAUDO_ECOCARDIOGRAMA);
              const laudoEletro = obterLaudoVinculado(ag.id, TIPO_LAUDO_ELETROCARDIOGRAMA);
              const osVinculada = ordensServicoPorAgendamento[ag.id];
              const osPaga = osEstaPaga(osVinculada?.status);
              const origemMeta = obterOrigemAtendimentoMeta(ag.origem_atendimento);
              const tituloAgendamento = obterTituloAgendamentoPorOrigem(ag.origem_atendimento, ag.clinica);
              const atendimentoDomiciliar =
                String(ag.origem_atendimento || "").trim().toLowerCase() === "domiciliar";
              const destinoNavegacao = atendimentoDomiciliar
                ? (ag.tutor_id ? tutoresEndereco[ag.tutor_id] : undefined)
                : (ag.clinica_id ? clinicasEndereco[ag.clinica_id] : undefined);
              const nomeDestinoNavegacao = atendimentoDomiciliar
                ? (ag.tutor || "atendimento domiciliar")
                : (ag.clinica || "clinica");
              const podeAbrirWaze = Boolean(montarWazeDestinoLocal(destinoNavegacao));
              const podeAbrirGoogleMaps = Boolean(montarGoogleMapsDestinoLocal(destinoNavegacao));
              const prazoReserva = obterEstadoPrazoReserva(ag, agoraReservas);
              const reservaEmAlerta = Boolean(prazoReserva?.emAlerta);
              const podeAbrirClienteModal = Boolean(ag.paciente_id || ag.tutor_id);
              const abrirClienteModal = () => {
                if (ag.paciente_id) {
                  setClienteModalAlvo({ pacienteId: ag.paciente_id });
                } else if (ag.tutor_id) {
                  setClienteModalAlvo({ tutorId: ag.tutor_id });
                }
              };

              return (
                <div
                  key={ag.id}
                  className={`fc-agenda-list-row ${
                    reservaEmAlerta
                      ? prazoReserva?.critico
                        ? "ring-2 ring-red-500 bg-red-50/70"
                        : "ring-2 ring-amber-400 bg-amber-50/70"
                      : ""
                  }`}
                >
                  <div className="flex flex-col lg:flex-row lg:justify-between lg:items-start gap-4">
                    {/* Info Principal */}
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-1 flex-wrap">
                        <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                          <Building className="w-4 h-4 text-gray-400" />
                          {tituloAgendamento}
                        </h3>
                        <span className={origemMeta.badgeClassName}>{origemMeta.descricao}</span>
                        <span className={`inline-flex items-center gap-2 rounded-lg border-2 px-3 py-1.5 text-sm font-semibold ${getStatusColor(ag.status)}`}>
                          <StatusIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>Status atual: {ag.status}</span>
                        </span>
                        {osPaga && (
                          <span
                            className="px-3 py-1 rounded-full text-xs font-medium border flex items-center gap-1 bg-emerald-50 text-emerald-700 border-emerald-200"
                            title={osVinculada?.numero_os ? `OS ${osVinculada.numero_os} ja recebida no financeiro` : "OS recebida no financeiro"}
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            Pago
                          </span>
                        )}
                      </div>

                      {reservaEmAlerta && prazoReserva && (
                        <div
                          className={`mb-3 flex items-start gap-2 rounded-xl border-2 p-3 font-bold ${
                            prazoReserva.critico
                              ? "border-red-500 bg-red-100 text-red-900"
                              : "border-amber-400 bg-amber-100 text-amber-900"
                          }`}
                          role="alert"
                        >
                          <AlertCircle
                            className={`mt-0.5 h-5 w-5 shrink-0 ${
                              prazoReserva.critico ? "animate-pulse" : ""
                            }`}
                          />
                          <div>
                            <div className="uppercase">
                              Atenção: esta reserva {prazoReserva.label}
                            </div>
                            <div className="text-sm font-semibold">
                              Reforce agora o envio dos dados do tutor e do pet para evitar a perda do horário.
                            </div>
                          </div>
                        </div>
                      )}

                      <div className="text-base font-semibold text-gray-900 mb-2">
                        {podeAbrirClienteModal ? (
                          <button
                            type="button"
                            onClick={abrirClienteModal}
                            className="text-left hover:text-blue-700 hover:underline"
                            title="Ver e editar dados do cliente"
                          >
                            {ag.paciente || "Animal nao informado"}
                          </button>
                        ) : (
                          ag.paciente || "Animal nao informado"
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-sm text-gray-600">
                        <div className="flex items-center gap-2">
                          <User className="w-4 h-4 text-gray-400" />
                          {podeAbrirClienteModal ? (
                            <button
                              type="button"
                              onClick={abrirClienteModal}
                              className="hover:text-blue-700 hover:underline"
                              title="Ver e editar dados do cliente"
                            >
                              {ag.tutor || "Tutor nao informado"}
                            </button>
                          ) : (
                            <span>{ag.tutor || "Tutor nao informado"}</span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-gray-400" />
                          <span className="font-medium">{formatarDataHoraAgendamento(ag)}</span>
                        </div>
                        {ag.servico && (
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-gray-700">{ag.servico}</span>
                          </div>
                        )}
                      </div>

                      {ag.observacoes && (
                        <div className="mt-3 text-sm text-gray-500 bg-gray-50 p-2 rounded">
                          <span className="font-medium">Obs:</span> {ag.observacoes}
                        </div>
                      )}
                    </div>

                    {/* Ações */}
                    <div className="flex flex-wrap gap-2 lg:flex-[1.5_1_0%] lg:justify-end">
                      {(podeReabilitarReserva(ag.status) || proximosStatus.length > 0) && (
                        <div
                          role="group"
                          aria-label={`Alterar status do agendamento de ${ag.paciente || "animal não informado"}`}
                          className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3"
                        >
                          <div className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-600">
                            Alterar status
                          </div>
                          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
                            {/* Reserva expirada pode ser reabilitada sem preencher os dados do paciente agora. */}
                            {podeReabilitarReserva(ag.status) && (
                              <button
                                type="button"
                                onClick={() => abrirModalReabilitarReserva(ag)}
                                disabled={reabilitandoReservaId === ag.id}
                                title="Reservar este horário novamente por mais um período"
                                className="col-span-2 inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800 shadow-sm transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-60 sm:col-span-1"
                              >
                                {reabilitandoReservaId === ag.id ? (
                                  <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
                                ) : (
                                  <TimerReset className="h-4 w-4" aria-hidden="true" />
                                )}
                                Reabilitar reserva
                              </button>
                            )}

                            {proximosStatus.map((novoStatus) => {
                              const desfazerRealizado = ag.status === 'Realizado' && novoStatus === 'Em atendimento';
                              const Icon = desfazerRealizado ? Undo2 : getStatusIcon(novoStatus);
                              const actionLabel = desfazerRealizado
                                ? "Desfazer realizado"
                                : acoesStatus.find((acao) => acao.status === novoStatus)?.label || novoStatus;

                              return (
                                <button
                                  key={novoStatus}
                                  type="button"
                                  onClick={() => atualizarStatus(ag.id, novoStatus)}
                                  disabled={atualizandoStatus === ag.id}
                                  className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800 shadow-sm transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-60 ${proximosStatus.length === 1 ? "col-span-2 sm:col-span-1" : ""}`}
                                >
                                  {atualizandoStatus === ag.id ? (
                                    <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
                                  ) : (
                                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                                  )}
                                  {actionLabel}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {osVinculada && (
                        <button
                          onClick={() => abrirRecebimentoPagamentoModal(ag.id)}
                          disabled={osPaga || recebendoPagamentoId === ag.id}
                          className={`px-3 py-1.5 text-sm rounded-lg transition-colors flex items-center gap-1 ${
                            osPaga
                              ? "text-emerald-700 bg-emerald-50 border border-emerald-200 cursor-not-allowed"
                              : "text-orange-700 hover:text-orange-900 hover:bg-orange-50 border border-orange-200"
                          }`}
                          title={
                            osPaga
                              ? `OS ${osVinculada.numero_os || osVinculada.id} ja paga`
                              : `Receber OS ${osVinculada.numero_os || osVinculada.id}`
                          }
                        >
                          {recebendoPagamentoId === ag.id ? (
                            <RefreshCw className="w-4 h-4 animate-spin" />
                          ) : (
                            <Wallet className="w-4 h-4" />
                          )}
                          {osPaga ? "Pago" : "Receber"}
                        </button>
                      )}

                      <EquipeAgendamento id={ag.id} paciente={ag.paciente} />
                      {/* Editar */}
                      <button
                        onClick={() => { setAgendamentoEditando(ag); setSlotSelecionado(null); setModalAberto(true); }}
                        className="px-3 py-1.5 text-sm text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition-colors"
                      >
                        Editar
                      </button>

                      <button
                        onClick={() => abrirFluxoAtendimento(ag)}
                        className="px-3 py-1.5 text-sm text-purple-700 hover:text-purple-900 hover:bg-purple-50 rounded-lg transition-colors flex items-center gap-1"
                        title="Abrir atendimento clinico para este agendamento"
                      >
                        <Stethoscope className="w-4 h-4" />
                        Atender
                      </button>

                      <button
                        onClick={() => abrirWazeParaDestino(destinoNavegacao, nomeDestinoNavegacao)}
                        disabled={!podeAbrirWaze}
                        className={`px-3 py-1.5 text-sm rounded-lg transition-colors flex items-center gap-1 ${
                          podeAbrirWaze
                            ? "text-sky-700 hover:text-sky-900 hover:bg-sky-50"
                            : "text-gray-400 bg-gray-50 cursor-not-allowed"
                        }`}
                        title={
                          podeAbrirWaze
                            ? `Abrir Waze para ${nomeDestinoNavegacao || "destino"}`
                            : "Destino sem endereco cadastrado"
                        }
                      >
                        <img
                          src="/icons/waze.svg"
                          alt="Waze"
                          className="h-[19.4px] w-[19.4px] rounded-sm object-contain"
                          loading="lazy"
                        />
                        Waze
                      </button>

                      <button
                        onClick={() => abrirGoogleMapsParaDestino(destinoNavegacao, nomeDestinoNavegacao)}
                        disabled={!podeAbrirGoogleMaps}
                        className={`px-3 py-1.5 text-sm rounded-lg transition-colors flex items-center gap-1 ${
                          podeAbrirGoogleMaps
                            ? "text-indigo-700 hover:text-indigo-900 hover:bg-indigo-50"
                            : "text-gray-400 bg-gray-50 cursor-not-allowed"
                        }`}
                        title={
                          podeAbrirGoogleMaps
                            ? `Abrir Google Maps para ${nomeDestinoNavegacao || "destino"}`
                            : "Destino sem endereco cadastrado"
                        }
                      >
                        <MapPin className="h-4 w-4" />
                        Maps
                      </button>

                      <details className="fc-agenda-row-menu">
                        <summary
                          className="list-none px-3 py-1.5 text-sm text-teal-700 hover:text-teal-900 hover:bg-teal-50 rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                          title="Escolher tipo de laudo"
                        >
                          <FileText className="w-4 h-4" />
                          Laudar
                          <ChevronDown className="w-4 h-4" />
                        </summary>
                        <div className="fc-agenda-row-menu-panel">
                          <button
                            type="button"
                            onClick={() => abrirFluxoLaudo(ag, TIPO_LAUDO_ECOCARDIOGRAMA)}
                            className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm text-gray-700 hover:bg-gray-50"
                          >
                            <span>Ecocardiograma</span>
                            <span className="text-xs text-gray-500">
                              {laudoEco ? "Editar existente" : "Novo laudo"}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => abrirFluxoLaudo(ag, TIPO_LAUDO_ELETROCARDIOGRAMA)}
                            className="flex w-full items-center justify-between gap-3 border-t px-4 py-3 text-left text-sm text-gray-700 hover:bg-gray-50"
                          >
                            <span>Eletrocardiograma</span>
                            <span className="text-xs text-gray-500">
                              {laudoEletro ? "Ver existente" : "Upload PDF"}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => abrirFluxoLaudo(ag, TIPO_LAUDO_PRESSAO_ARTERIAL)}
                            className="flex w-full items-center justify-between gap-3 border-t px-4 py-3 text-left text-sm text-gray-700 hover:bg-gray-50"
                          >
                            <span>Pressao arterial</span>
                            <span className="text-xs text-gray-500">
                              {obterLaudoVinculado(ag.id, TIPO_LAUDO_PRESSAO_ARTERIAL) ? "Editar existente" : "Novo laudo"}
                            </span>
                          </button>
                        </div>
                      </details>

                      {laudoVinculado && laudoPronto && (
                        <button
                          onClick={() => baixarLaudoPdf(ag)}
                          className="px-3 py-1.5 text-sm text-emerald-700 hover:text-emerald-900 hover:bg-emerald-50 rounded-lg transition-colors flex items-center gap-1"
                          title={`Baixar ${laudoVinculado.titulo}`}
                        >
                          <Download className="w-4 h-4" />
                          Baixar laudo
                        </button>
                      )}

                      {/* Excluir */}
                      <button
                        onClick={() => setConfirmando({ id: ag.id, acao: "excluir" })}
                        className="p-1.5 text-red-600 hover:text-red-800 hover:bg-red-50 rounded-lg transition-colors"
                        title="Excluir"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
