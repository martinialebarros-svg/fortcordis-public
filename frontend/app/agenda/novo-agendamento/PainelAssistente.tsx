"use client";

// Novo agendamento: painel do assistente (etapas, ofertas sugeridas, crédito do cliente).
// Antes ficava dentro de NovoAgendamentoModal.tsx; o texto do bloco e o mesmo.

import { Sparkles } from "lucide-react";

import type { SugestaoHorarioItem, AssistenteDecisao, EtapaWizardNovo } from "./tipos";
import {
  ETAPAS_WIZARD_NOVO,
  formatarMoedaBRL,
  resumirDeslocamentoSugestao,
  resumirPrimeiraSaidaSugestao,
} from "./utilitarios";

type PainelAssistenteProps = {
  descricaoAssistente: string;
  mensagemProximidade: string;
  isEditando: boolean;
  etapaWizardAtual: EtapaWizardNovo | null;
  indiceEtapaWizardNovo: number;
  assistenteProntoParaSugerir: boolean;
  atendimentoDomiciliar: boolean;
  itensIgnoradosJanela: number;
  erroSugestoes: string;
  mensagemSugestoes: string;
  ofertasPanoramicasConsultadas: boolean;
  totalSugestoes: number;
  dataSelecionadaPassada: boolean;
  isAdmin: boolean;
  liberarFluxoRetroativoAdmin: () => void;
  sugestoesHorario: SugestaoHorarioItem[];
  toBrDate: (isoDate?: string | undefined) => string;
  extrairHoraDataHora: (value: string) => string;
  confirmarAceiteSugestao: (item: SugestaoHorarioItem, indice: number) => Promise<void>;
  indiceOfertaEmValidacao: number | null;
  loading: boolean;
  decisaoAssistente: AssistenteDecisao;
  liberarFluxoManual: () => void;
  carregandoCreditoCliente: boolean;
  erroCreditoCliente: string;
  clienteComCredito: boolean;
  saldoCreditoCliente: number;
  aplicarSugestaoHorario: (item: SugestaoHorarioItem) => boolean;
};

export default function PainelAssistente({ descricaoAssistente, mensagemProximidade, isEditando, etapaWizardAtual, indiceEtapaWizardNovo, assistenteProntoParaSugerir, atendimentoDomiciliar, itensIgnoradosJanela, erroSugestoes, mensagemSugestoes, ofertasPanoramicasConsultadas, totalSugestoes, dataSelecionadaPassada, isAdmin, liberarFluxoRetroativoAdmin, sugestoesHorario, toBrDate, extrairHoraDataHora, confirmarAceiteSugestao, indiceOfertaEmValidacao, loading, decisaoAssistente, liberarFluxoManual, carregandoCreditoCliente, erroCreditoCliente, clienteComCredito, saldoCreditoCliente, aplicarSugestaoHorario }: PainelAssistenteProps) {
  return (
    <>
      <div className="fc-appointment-assistant-detail rounded-lg border p-3 space-y-3">
        <div className="text-sm font-medium text-blue-900 flex items-center gap-2">
          <Sparkles className="h-4 w-4" />
          Panorama e desfecho do assistente
        </div>

        <p className="text-xs text-blue-800">
          {descricaoAssistente}
        </p>

        {mensagemProximidade && (
          <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            <strong>Assistente inteligente:</strong> {mensagemProximidade}
            {!isEditando && (
              <div className="mt-1">
                Proximo passo: gerar melhor oferta para visualizar o panorama completo antes de confirmar com o cliente.
              </div>
            )}
          </div>
        )}

        {!isEditando && etapaWizardAtual && (
          <div className="rounded-md border border-blue-200 bg-white px-2 py-2 space-y-2">
            <div className="text-xs font-semibold text-blue-900">
              Etapa atual: {indiceEtapaWizardNovo + 1}/{ETAPAS_WIZARD_NOVO.length} - {etapaWizardAtual.titulo}
            </div>
            <div className="text-[11px] text-blue-700">
              {etapaWizardAtual.descricao}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {ETAPAS_WIZARD_NOVO.map((etapa, idx) => {
                const concluida = idx < indiceEtapaWizardNovo;
                const ativa = idx === indiceEtapaWizardNovo;
                const className = ativa
                  ? "rounded-md border border-blue-300 bg-blue-50 px-2 py-1"
                  : concluida
                    ? "rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1"
                    : "rounded-md border border-gray-200 bg-gray-50 px-2 py-1";
                const tituloClass = ativa
                  ? "text-[11px] font-semibold text-blue-900"
                  : concluida
                    ? "text-[11px] font-semibold text-emerald-900"
                    : "text-[11px] font-semibold text-gray-600";
                const descClass = ativa
                  ? "text-[11px] text-blue-700"
                  : concluida
                    ? "text-[11px] text-emerald-700"
                    : "text-[11px] text-gray-500";

                return (
                  <div key={etapa.id} className={className}>
                    <div className={tituloClass}>Etapa {idx + 1}: {etapa.titulo}</div>
                    <div className={descClass}>{etapa.descricao}</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {!isEditando && !assistenteProntoParaSugerir && (
          <div className="rounded-md border border-blue-200 bg-white px-2 py-1 text-xs text-blue-700">
            Preencha {atendimentoDomiciliar ? "tutor georreferenciado" : "clinica georreferenciada"}, servico e data para iniciar o assistente guiado.
          </div>
        )}

        {itensIgnoradosJanela > 0 && (
          <div className="rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-xs text-amber-800">
            {itensIgnoradosJanela} opcao(oes) foram ignoradas por estarem fora da janela operacional/agenda fechada.
          </div>
        )}

        {erroSugestoes && (
          <div className="rounded-md border border-red-200 bg-red-50 px-2 py-1 text-xs text-red-700">
            {erroSugestoes}
          </div>
        )}

        {mensagemSugestoes && !erroSugestoes && (
          <div className="rounded-md border border-blue-200 bg-white px-2 py-1 text-xs text-blue-700">
            {mensagemSugestoes}
          </div>
        )}

        {!isEditando && assistenteProntoParaSugerir && ofertasPanoramicasConsultadas && totalSugestoes === 0 && dataSelecionadaPassada && (
          <div className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 space-y-2">
            <div className="text-xs text-amber-900">
              Data passada detectada sem oferta operacional. Para lancamento retroativo, e obrigatorio registrar justificativa.
            </div>
            {isAdmin ? (
              <button
                type="button"
                onClick={liberarFluxoRetroativoAdmin}
                className="px-3 py-1.5 rounded-md bg-amber-600 text-white text-xs hover:bg-amber-700"
              >
                Liberar lancamento retroativo (admin)
              </button>
            ) : (
              <div className="text-xs text-amber-800">
                Seu perfil nao pode liberar lancamento retroativo. Solicite um administrador.
              </div>
            )}
          </div>
        )}

        {!isEditando && totalSugestoes > 0 && (
          <div className="rounded-md border border-blue-300 bg-white px-3 py-3 space-y-2">
            <div className="text-xs font-semibold text-blue-900">
              Panorama de ofertas: {totalSugestoes} opcao(oes) sugerida(s)
            </div>
            <div className="space-y-2">
              {sugestoesHorario.map((item, idx) => (
                <div
                  key={`${item.inicio}-${idx}`}
                  className="rounded-md border border-blue-100 bg-blue-50/30 px-2 py-2"
                >
                  <div className="text-sm font-medium text-gray-900">
                    Oferta {idx + 1}: {toBrDate(String(item.inicio || "").split(" ")[0])} - {extrairHoraDataHora(item.inicio)} a{" "}
                    {extrairHoraDataHora(item.fim)}
                  </div>
                  <div className="text-xs text-gray-600">
                    Entre atendimentos: {item.tempo_deslocamento_total_min} min | Risco: {item.risco}
                  </div>
                  {resumirPrimeiraSaidaSugestao(item) && (
                    <div className="text-xs font-medium text-teal-800">
                      {resumirPrimeiraSaidaSugestao(item)}
                    </div>
                  )}
                  <div className="text-xs text-gray-500">
                    {resumirDeslocamentoSugestao(item)}
                  </div>
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => void confirmarAceiteSugestao(item, idx)}
                      disabled={indiceOfertaEmValidacao !== null || loading}
                      className="px-3 py-1.5 rounded-md bg-emerald-600 text-white text-xs hover:bg-emerald-700 disabled:cursor-wait disabled:opacity-60"
                    >
                      {indiceOfertaEmValidacao === idx ? "Revalidando oferta..." : "Cliente aceitou esta oferta"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {!isEditando && assistenteProntoParaSugerir && ofertasPanoramicasConsultadas && totalSugestoes > 0 && decisaoAssistente === "pendente" && (
          <button
            type="button"
            onClick={liberarFluxoManual}
            disabled={indiceOfertaEmValidacao !== null}
            className="px-3 py-1.5 rounded-md border border-amber-300 text-amber-700 text-xs hover:bg-amber-50"
          >
            Nenhuma oferta atende a necessidade do cliente (recusar todas)
          </button>
        )}

        {!isEditando && decisaoAssistente === "aceito" && (
          <div className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-xs text-emerald-800">
            Aceite do cliente registrado. Agora basta salvar o agendamento.
          </div>
        )}

        {!isEditando && carregandoCreditoCliente && (
          <div className="rounded-md border border-cyan-200 bg-cyan-50 px-2 py-1 text-xs text-cyan-800">
            Verificando se o cliente possui credito disponivel...
          </div>
        )}

        {!isEditando && erroCreditoCliente && !carregandoCreditoCliente && (
          <div className="rounded-md border border-amber-300 bg-amber-50 px-2 py-1 text-xs text-amber-800">
            {erroCreditoCliente}
          </div>
        )}

        {clienteComCredito && !carregandoCreditoCliente && (
          <div className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            Cliente com credito ativo: <strong>{formatarMoedaBRL(saldoCreditoCliente)}</strong>. Confirme com
            o cliente se deseja abater esse valor neste novo agendamento.
          </div>
        )}

        {isEditando && sugestoesHorario.length > 0 && (
          <div className="space-y-2">
            {sugestoesHorario.map((item, idx) => (
              <button
                key={`${item.inicio}-${idx}`}
                type="button"
                onClick={() => aplicarSugestaoHorario(item)}
                className="w-full rounded-md border border-blue-200 bg-white px-3 py-2 text-left hover:border-blue-400"
              >
                <div className="text-sm font-medium text-gray-900">
                  {extrairHoraDataHora(item.inicio)} - {extrairHoraDataHora(item.fim)}
                </div>
                <div className="text-xs text-gray-600">
                  Entre atendimentos: {item.tempo_deslocamento_total_min} min | Risco: {item.risco}
                </div>
                {resumirPrimeiraSaidaSugestao(item) && (
                  <div className="mt-1 text-xs font-medium text-teal-800">
                    {resumirPrimeiraSaidaSugestao(item)}
                  </div>
                )}
                <div className="mt-1 text-xs text-gray-500">
                  {resumirDeslocamentoSugestao(item)}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
