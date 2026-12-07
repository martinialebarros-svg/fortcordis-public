"use client";

import type { Dispatch, MutableRefObject, SetStateAction } from "react";
import { formatarDataHoraCurta, formatarValor, getStatusColor, getStatusIcon, statusExibidoOS, valorEmAbertoOS } from "../utilitarios";
import { CheckCircle, DollarSign, Edit, FileText, Mail, MessageCircle, Receipt, Trash2, Undo2 } from "lucide-react";
import { PLACEHOLDERS_MENSAGEM_RECIBO } from "../constantes";
import type { OrdemServico } from "../tipos";

export interface AbaOrdensProps {
  loadingOrdens: boolean;
  ordensDesatualizadas: boolean;
  validandoSelecao: boolean;
  falhasCarregamento: string[];
  totalOrdens: number;
  osRecebidasFiltradas: OrdemServico[];
  osSelecionadasRecibo: number[];
  osPendentesFiltradas: OrdemServico[];
  osSelecionadasBaixa: number[];
  totalSelecionadoBaixa: number;
  selecionarTodasPendentesVisiveis: () => void;
  limparSelecaoBaixa: () => void;
  abrirRecebimentoLoteOS: (ids: number[]) => Promise<void>;
  selecionarTodasRecebidasVisiveis: () => void;
  limparSelecaoRecibo: () => void;
  abrirPreviewRecibo: (ids: number[], agrupar: boolean) => Promise<void>;
  carregandoPreviewRecibo: boolean;
  baixarReciboOSPDF: (ids: number[], agrupar: boolean) => Promise<void>;
  abrirComposerCompartilhamentoRecibo: (canal: "whatsapp" | "email", ids: number[], agrupar: boolean) => Promise<void>;
  restaurarModeloMensagemRecibo: (tipo: "individual" | "agrupado") => void;
  inserirPlaceholderModeloRecibo: (placeholder: string, tipo: "individual" | "agrupado") => void;
  textareaMensagemReciboIndividualRef: MutableRefObject<HTMLTextAreaElement | null>;
  mensagemReciboIndividualModelo: string;
  setMensagemReciboIndividualModelo: Dispatch<SetStateAction<string>>;
  textareaMensagemReciboAgrupadoRef: MutableRefObject<HTMLTextAreaElement | null>;
  mensagemReciboAgrupadoModelo: string;
  setMensagemReciboAgrupadoModelo: Dispatch<SetStateAction<string>>;
  osFiltradas: OrdemServico[];
  osHighlightId: number | null;
  toggleSelecaoReciboOS: (osId: number) => void;
  toggleSelecaoBaixaOS: (osId: number) => void;
  handlePagarOS: (os: OrdemServico) => void;
  avisarReciboPeloWhatsAppOficial: (os: OrdemServico) => Promise<void>;
  enviandoWhatsAppOficialOsId: number | null;
  abrirDesfazerRecebimentoOS: (os: OrdemServico) => void;
  handleEditarOS: (os: OrdemServico) => void;
  abrirAjusteValorOS: (os: OrdemServico) => Promise<void>;
  handleExcluirOS: (os: OrdemServico) => Promise<void>;
}

export default function AbaOrdens({
  loadingOrdens,
  ordensDesatualizadas,
  validandoSelecao,
  falhasCarregamento,
  totalOrdens,
  osRecebidasFiltradas,
  osSelecionadasRecibo,
  osPendentesFiltradas,
  osSelecionadasBaixa,
  totalSelecionadoBaixa,
  selecionarTodasPendentesVisiveis,
  limparSelecaoBaixa,
  abrirRecebimentoLoteOS,
  selecionarTodasRecebidasVisiveis,
  limparSelecaoRecibo,
  abrirPreviewRecibo,
  carregandoPreviewRecibo,
  baixarReciboOSPDF,
  abrirComposerCompartilhamentoRecibo,
  restaurarModeloMensagemRecibo,
  inserirPlaceholderModeloRecibo,
  textareaMensagemReciboIndividualRef,
  mensagemReciboIndividualModelo,
  setMensagemReciboIndividualModelo,
  textareaMensagemReciboAgrupadoRef,
  mensagemReciboAgrupadoModelo,
  setMensagemReciboAgrupadoModelo,
  osFiltradas,
  osHighlightId,
  toggleSelecaoReciboOS,
  toggleSelecaoBaixaOS,
  handlePagarOS,
  avisarReciboPeloWhatsAppOficial,
  enviandoWhatsAppOficialOsId,
  abrirDesfazerRecebimentoOS,
  handleEditarOS,
  abrirAjusteValorOS,
  handleExcluirOS,
}: AbaOrdensProps) {
  return (
    <fieldset className="fc-finance-content min-w-0" disabled={loadingOrdens || ordensDesatualizadas || validandoSelecao || falhasCarregamento.includes("Ordens de servico")}>
      <div className="p-5 border-b flex flex-col lg:flex-row lg:justify-between lg:items-center gap-3">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">
            Ordens de Servico
            <span className="text-sm font-normal text-gray-500 ml-2">
              ({ordensDesatualizadas ? "—" : totalOrdens})
            </span>
          </h2>
          <p className="text-sm text-gray-500">
            Geradas por agendamentos ou pelo upload de laudos
          </p>
          <p className="text-xs text-emerald-700 mt-1">
            {osRecebidasFiltradas.length} OS recebida(s) visivel(is) | {osSelecionadasRecibo.length} selecionada(s) para recibo
          </p>
          <p className="text-xs text-amber-700 mt-1">
            {osPendentesFiltradas.length} OS pendente(s) visivel(is) | {osSelecionadasBaixa.length} selecionada(s) para baixa
            {osSelecionadasBaixa.length > 0 ? ` | Total ${formatarValor(totalSelecionadoBaixa)}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={selecionarTodasPendentesVisiveis}
            disabled={osPendentesFiltradas.length === 0}
            className="px-3 py-1.5 text-sm bg-white border border-amber-300 text-amber-800 rounded-lg hover:bg-amber-50 disabled:opacity-50"
          >
            Selecionar pendentes
          </button>
          <button
            onClick={limparSelecaoBaixa}
            disabled={osSelecionadasBaixa.length === 0}
            className="px-3 py-1.5 text-sm bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50"
          >
            Limpar baixa
          </button>
          <button
            onClick={() => abrirRecebimentoLoteOS(osSelecionadasBaixa)}
            disabled={osSelecionadasBaixa.length === 0}
            className="px-3 py-1.5 text-sm bg-emerald-600 text-white hover:bg-emerald-700 rounded-lg flex items-center gap-1 disabled:opacity-50"
          >
            <CheckCircle className="w-4 h-4" />
            Receber selecionadas
          </button>
          <button
            onClick={selecionarTodasRecebidasVisiveis}
            disabled={osRecebidasFiltradas.length === 0}
            className="px-3 py-1.5 text-sm bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50"
          >
            Selecionar recebidas
          </button>
          <button
            onClick={limparSelecaoRecibo}
            disabled={osSelecionadasRecibo.length === 0}
            className="px-3 py-1.5 text-sm bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50"
          >
            Limpar selecao
          </button>
          <button
            onClick={() => abrirPreviewRecibo(osSelecionadasRecibo, osSelecionadasRecibo.length > 1)}
            disabled={osSelecionadasRecibo.length === 0 || carregandoPreviewRecibo}
            className="px-3 py-1.5 text-sm bg-white border border-blue-200 text-blue-700 rounded-lg hover:bg-blue-50 flex items-center gap-1 disabled:opacity-50"
          >
            <FileText className="w-4 h-4" />
            {carregandoPreviewRecibo ? "Abrindo previa..." : "Previa"}
          </button>
          <button
            onClick={() => baixarReciboOSPDF(osSelecionadasRecibo, false)}
            disabled={osSelecionadasRecibo.length === 0}
            className="px-3 py-1.5 text-sm bg-blue-100 text-blue-700 hover:bg-blue-200 rounded-lg flex items-center gap-1 disabled:opacity-50"
          >
            <Receipt className="w-4 h-4" />
            Gerar recibo
          </button>
          <button
            onClick={() => baixarReciboOSPDF(osSelecionadasRecibo, true)}
            disabled={osSelecionadasRecibo.length === 0}
            className="px-3 py-1.5 text-sm bg-emerald-600 text-white hover:bg-emerald-700 rounded-lg flex items-center gap-1 disabled:opacity-50"
          >
            <Receipt className="w-4 h-4" />
            Gerar recibo agrupado
          </button>
          <button
            onClick={() => abrirComposerCompartilhamentoRecibo("whatsapp", osSelecionadasRecibo, osSelecionadasRecibo.length > 1)}
            disabled={osSelecionadasRecibo.length === 0}
            className="px-3 py-1.5 text-sm bg-green-600 text-white hover:bg-green-700 rounded-lg flex items-center gap-1 disabled:opacity-50"
          >
            <MessageCircle className="w-4 h-4" />
            WhatsApp
          </button>
          <button
            onClick={() => abrirComposerCompartilhamentoRecibo("email", osSelecionadasRecibo, osSelecionadasRecibo.length > 1)}
            disabled={osSelecionadasRecibo.length === 0}
            className="px-3 py-1.5 text-sm bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-lg flex items-center gap-1 disabled:opacity-50"
          >
            <Mail className="w-4 h-4" />
            E-mail
          </button>
        </div>
      </div>
    
      <div className="p-4 border-b bg-white space-y-5">
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-sm font-medium text-gray-700">Mensagem base do recibo individual</label>
            <button
              onClick={() => restaurarModeloMensagemRecibo("individual")}
              className="text-xs text-blue-600 hover:text-blue-700"
            >
              Restaurar padrao
            </button>
          </div>
          <div className="flex flex-wrap gap-2 mb-2">
            {PLACEHOLDERS_MENSAGEM_RECIBO.map((item) => (
              <button
                key={`individual-${item.valor}`}
                type="button"
                onClick={() => inserirPlaceholderModeloRecibo(item.valor, "individual")}
                className="px-2.5 py-1 text-xs rounded-full border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
              >
                {item.label}: <span className="font-mono">{item.valor}</span>
              </button>
            ))}
          </div>
          <textarea
            ref={textareaMensagemReciboIndividualRef}
            rows={6}
            value={mensagemReciboIndividualModelo}
            onChange={(e) => setMensagemReciboIndividualModelo(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white"
          />
        </div>
    
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-sm font-medium text-gray-700">Mensagem base do recibo agrupado</label>
            <button
              onClick={() => restaurarModeloMensagemRecibo("agrupado")}
              className="text-xs text-blue-600 hover:text-blue-700"
            >
              Restaurar padrao
            </button>
          </div>
          <div className="flex flex-wrap gap-2 mb-2">
            {PLACEHOLDERS_MENSAGEM_RECIBO.map((item) => (
              <button
                key={`agrupado-${item.valor}`}
                type="button"
                onClick={() => inserirPlaceholderModeloRecibo(item.valor, "agrupado")}
                className="px-2.5 py-1 text-xs rounded-full border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
              >
                {item.label}: <span className="font-mono">{item.valor}</span>
              </button>
            ))}
          </div>
          <textarea
            ref={textareaMensagemReciboAgrupadoRef}
            rows={7}
            value={mensagemReciboAgrupadoModelo}
            onChange={(e) => setMensagemReciboAgrupadoModelo(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white"
          />
        </div>
      </div>
    
      {loadingOrdens || ordensDesatualizadas || falhasCarregamento.includes("Ordens de servico") ? (
        <div className="p-8 text-center text-gray-500">Carregando...</div>
      ) : osFiltradas.length === 0 ? (
        <div className="p-12 text-center">
          <FileText className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">Nenhuma ordem de servico encontrada</p>
        </div>
      ) : (
        <div className="divide-y">
          {osFiltradas.map((os) => (
            <div
              key={os.id}
              id={`os-row-${os.id}`}
              className={`p-4 transition-colors ${
                osHighlightId === os.id
                  ? "bg-amber-50 ring-2 ring-amber-200"
                  : "hover:bg-gray-50"
              }`}
            >
              <div className="flex flex-col lg:flex-row lg:items-start gap-4">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={
                      os.status === "Pago"
                        ? osSelecionadasRecibo.includes(os.id)
                        : osSelecionadasBaixa.includes(os.id)
                    }
                    disabled={os.status !== "Pago" && os.status !== "Pendente"}
                    onChange={() => {
                      if (os.status === "Pago") {
                        toggleSelecaoReciboOS(os.id);
                      } else if (os.status === "Pendente") {
                        toggleSelecaoBaixaOS(os.id);
                      }
                    }}
                    className="h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500 disabled:cursor-not-allowed disabled:opacity-40"
                    title={
                      os.status === "Pago"
                        ? "Selecionar para recibo"
                        : os.status === "Pendente"
                          ? "Selecionar para baixa em lote"
                          : "Apenas OS recebidas geram recibo e OS pendentes podem ser recebidas em lote"
                    }
                  />
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 bg-blue-100">
                    <FileText className="w-5 h-5 text-blue-600" />
                  </div>
                </div>
    
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-gray-900">
                      {formatarDataHoraCurta(os.data_atendimento)}
                    </span>
                    <span className="text-sm font-semibold text-gray-900">
                      - {os.destinatario_tipo === "veterinario"
                        ? `Responsável: ${os.destinatario_nome || "Veterinário não informado"}`
                        : os.clinica || "Clinica nao informada"}
                    </span>
                    <span className={`px-2 py-0.5 text-xs rounded-full ${getStatusColor(statusExibidoOS(os))}`}>
                      {getStatusIcon(statusExibidoOS(os))}
                      <span className="ml-1">{statusExibidoOS(os)}</span>
                    </span>
                    <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded">
                      {os.tipo_horario === "plantao" ? "Plantao" : "Comercial"}
                    </span>
                    <span className="text-xs text-gray-400">OS #{os.numero_os}</span>
                  </div>
    
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-700">
                    <span className="font-semibold">{os.paciente || "Paciente nao informado"}</span>
                    <span>Tutor: {os.tutor || "Nao informado"}</span>
                    <span>Servico: {os.servico || "Nao informado"}</span>
                  </div>
    
                  {(os.observacoes || "").trim() && (
                    <p className="text-xs text-gray-500 line-clamp-2">
                      Obs: {os.observacoes}
                    </p>
                  )}
                </div>
    
                <div className="flex items-center gap-3 lg:ml-2">
                  <div className="text-right min-w-[120px]">
                    <p className="font-bold text-gray-900">{formatarValor(valorEmAbertoOS(os))}</p>
                    {Number(os.valor_recebido || 0) > 0 && (
                      <p className="text-xs text-emerald-700">Recebido: {formatarValor(Number(os.valor_recebido || 0))}</p>
                    )}
                    {(os.desconto || 0) > 0 && (
                      <p className="text-xs text-gray-400">Desc: {formatarValor(os.desconto)}</p>
                    )}
                  </div>
    
                  <div className="flex flex-wrap justify-end gap-2">
                    {os.status === "Pendente" && (
                      <button
                        onClick={() => handlePagarOS(os)}
                        className="px-3 py-1.5 text-sm bg-green-600 text-white hover:bg-green-700 rounded-lg flex items-center gap-1"
                        title="Marcar como pago e criar transacao"
                      >
                        <CheckCircle className="w-4 h-4" />
                        Receber
                      </button>
                    )}
                    {(os.status === "Pago" || Number(os.valor_recebido || 0) > 0) && (
                      <button
                        onClick={() => abrirPreviewRecibo([os.id], false)}
                        className="px-3 py-1.5 text-sm bg-white border border-blue-200 text-blue-700 hover:bg-blue-50 rounded-lg flex items-center gap-1"
                        title="Visualizar recibo desta OS"
                      >
                        <FileText className="w-4 h-4" />
                        Previa
                      </button>
                    )}
                    {os.status === "Pago" && (
                      <button
                        onClick={() => baixarReciboOSPDF([os.id], false)}
                        className="px-3 py-1.5 text-sm bg-emerald-100 text-emerald-700 hover:bg-emerald-200 rounded-lg flex items-center gap-1"
                        title="Gerar recibo desta OS"
                      >
                        <Receipt className="w-4 h-4" />
                        Recibo
                      </button>
                    )}
                    {os.status === "Pago" && (
                      <button
                        onClick={() => abrirComposerCompartilhamentoRecibo("whatsapp", [os.id], false)}
                        className="px-3 py-1.5 text-sm bg-green-100 text-green-700 hover:bg-green-200 rounded-lg flex items-center gap-1"
                        title="Compartilhar recibo por WhatsApp"
                      >
                        <MessageCircle className="w-4 h-4" />
                        WhatsApp
                      </button>
                    )}
                    {os.status === "Pago" && (
                      <button
                        onClick={() => void avisarReciboPeloWhatsAppOficial(os)}
                        disabled={enviandoWhatsAppOficialOsId === os.id}
                        className="px-3 py-1.5 text-sm bg-green-600 text-white hover:bg-green-700 rounded-lg flex items-center gap-1 disabled:opacity-50"
                        title="Avisar pelo WhatsApp oficial que o recibo esta disponivel"
                      >
                        <MessageCircle className="w-4 h-4" />
                        {enviandoWhatsAppOficialOsId === os.id ? "Enviando..." : "FortCordis"}
                      </button>
                    )}
                    {os.status === "Pago" && (
                      <button
                        onClick={() => abrirComposerCompartilhamentoRecibo("email", [os.id], false)}
                        className="px-3 py-1.5 text-sm bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-lg flex items-center gap-1"
                        title="Compartilhar recibo por e-mail"
                      >
                        <Mail className="w-4 h-4" />
                        E-mail
                      </button>
                    )}
                    {os.status === "Pago" && (
                      <button
                        onClick={() => abrirDesfazerRecebimentoOS(os)}
                        className="px-3 py-1.5 text-sm bg-amber-100 text-amber-700 hover:bg-amber-200 rounded-lg flex items-center gap-1"
                        title={os.status === "Pago" ? "Desfazer recebimento" : "Desfazer todos os recebimentos desta OS"}
                      >
                        <Undo2 className="w-4 h-4" />
                        Desfazer
                      </button>
                    )}
                    <button
                      onClick={() => handleEditarOS(os)}
                      disabled={Number(os.valor_recebido || 0) > 0}
                      className="px-3 py-1.5 text-sm bg-blue-100 text-blue-700 hover:bg-blue-200 rounded-lg flex items-center gap-1"
                      title="Editar OS"
                    >
                      <Edit className="w-4 h-4" />
                      Editar
                    </button>
                    {os.status === "Pendente" && Number(os.valor_recebido || 0) <= 0 && (
                      <button
                        onClick={() => void abrirAjusteValorOS(os)}
                        aria-label={`Ajustar valor da OS ${os.numero_os}`}
                        className="px-3 py-1.5 text-sm bg-amber-100 text-amber-800 hover:bg-amber-200 rounded-lg flex items-center gap-1"
                      >
                        <DollarSign className="w-4 h-4" />
                        Ajustar valor
                      </button>
                    )}
                    {(!os.laudo_id || os.status !== "Cancelado") && <button
                      onClick={() => handleExcluirOS(os)}
                      disabled={Number(os.valor_recebido || 0) > 0 || (Boolean(os.laudo_id) && os.status !== "Pendente")}
                      className="p-1.5 text-red-600 hover:bg-red-50 rounded disabled:opacity-50 disabled:cursor-not-allowed"
                      title={os.laudo_id
                        ? os.status === "Pago" ? "Desfaca o recebimento antes de cancelar esta OS" : "Cancelar OS"
                        : "Excluir OS"}
                      aria-label={os.laudo_id ? "Cancelar OS" : "Excluir OS"}
                    >
                      {os.laudo_id ? "Cancelar" : <Trash2 className="w-4 h-4" />}
                    </button>}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </fieldset>
  );
}
