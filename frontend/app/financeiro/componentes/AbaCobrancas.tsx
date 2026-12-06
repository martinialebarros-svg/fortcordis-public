"use client";

import type { Dispatch, MutableRefObject, SetStateAction } from "react";
import { formatarDataHoraCurta, formatarValor, getStatusColor, getStatusIcon, statusExibidoOS, valorEmAbertoOS } from "../utilitarios";
import { CheckCircle, ChevronDown, Copy, DollarSign, Download, Edit, FileText, MessageCircle, Trash2, Undo2 } from "lucide-react";
import { PLACEHOLDERS_MENSAGEM_COBRANCA } from "../constantes";
import type { GrupoCobrancaDestinatario, OrdemServico } from "../tipos";
import type { BillingGroup } from "@/lib/cobrancas-loading";

export interface AbaCobrancasProps {
  totalGrupos: number;
  totalPendenteAgrupado: number;
  baixarRelatorioPendenciasPDF: (grupo?: GrupoCobrancaDestinatario) => Promise<void>;
  loadingOrdens: boolean;
  cobrancasDesatualizadas: boolean;
  falhasCarregamento: string[];
  abrirRecebimentoLoteOS: (ids: number[]) => Promise<void>;
  osSelecionadasBaixa: number[];
  validandoSelecao: boolean;
  carregandoGrupo: boolean;
  restaurarModeloMensagem: () => void;
  inserirPlaceholderNoModelo: (placeholder: string) => void;
  textareaMensagemRef: MutableRefObject<HTMLTextAreaElement | null>;
  mensagemCobrancaModelo: string;
  setMensagemCobrancaModelo: Dispatch<SetStateAction<string>>;
  paginaAtualCobrancas: number;
  setPaginaCobrancas: Dispatch<SetStateAction<{ chave: string; numero: number; }>>;
  chaveOrdens: string;
  recarregarCobrancas: () => Promise<BillingGroup[] | undefined>;
  gruposRemotos: BillingGroup[];
  grupoAberto: string | null;
  gruposCobrancaDestinatario: GrupoCobrancaDestinatario[];
  fecharGrupo: () => void;
  abrirDetalhesGrupo: (grupo: BillingGroup) => Promise<void>;
  erroGrupo: string;
  copiarMensagemCobranca: (grupo: GrupoCobrancaDestinatario) => Promise<void>;
  enviarCobrancaWhatsApp: (grupo: GrupoCobrancaDestinatario) => Promise<void>;
  enviandoWhatsAppOficialGrupoKey: string | null;
  enviandoWhatsAppOficialOsId: number | null;
  osHighlightId: number | null;
  toggleSelecaoBaixaOS: (osId: number) => void;
  handlePagarOS: (os: OrdemServico) => void;
  handleEditarOS: (os: OrdemServico) => void;
  abrirAjusteValorOS: (os: OrdemServico) => Promise<void>;
  abrirDesfazerRecebimentoOS: (os: OrdemServico) => void;
  handleExcluirOS: (os: OrdemServico) => Promise<void>;
}

export default function AbaCobrancas({
  totalGrupos,
  totalPendenteAgrupado,
  baixarRelatorioPendenciasPDF,
  loadingOrdens,
  cobrancasDesatualizadas,
  falhasCarregamento,
  abrirRecebimentoLoteOS,
  osSelecionadasBaixa,
  validandoSelecao,
  carregandoGrupo,
  restaurarModeloMensagem,
  inserirPlaceholderNoModelo,
  textareaMensagemRef,
  mensagemCobrancaModelo,
  setMensagemCobrancaModelo,
  paginaAtualCobrancas,
  setPaginaCobrancas,
  chaveOrdens,
  recarregarCobrancas,
  gruposRemotos,
  grupoAberto,
  gruposCobrancaDestinatario,
  fecharGrupo,
  abrirDetalhesGrupo,
  erroGrupo,
  copiarMensagemCobranca,
  enviarCobrancaWhatsApp,
  enviandoWhatsAppOficialGrupoKey,
  enviandoWhatsAppOficialOsId,
  osHighlightId,
  toggleSelecaoBaixaOS,
  handlePagarOS,
  handleEditarOS,
  abrirAjusteValorOS,
  abrirDesfazerRecebimentoOS,
  handleExcluirOS,
}: AbaCobrancasProps) {
  return (
    <div className="fc-finance-content">
      <div className="p-5 border-b flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">
            Cobrancas por Destinatario
            <span className="text-sm font-normal text-gray-500 ml-2">
              ({totalGrupos})
            </span>
          </h2>
          <p className="text-xs text-amber-700 mt-1">
            Pendencias totais: <span className="font-semibold">{formatarValor(totalPendenteAgrupado)}</span>
          </p>
        </div>
        <button
          onClick={() => baixarRelatorioPendenciasPDF()}
          disabled={loadingOrdens || cobrancasDesatualizadas || falhasCarregamento.includes("Cobrancas")}
          className="inline-flex items-center gap-2 px-3 py-2 text-sm bg-white border border-amber-300 text-amber-800 rounded-lg hover:bg-amber-100"
        >
          <Download className="w-4 h-4" />
          Baixar relatorio pendente (PDF)
        </button>
        <button
          onClick={() => abrirRecebimentoLoteOS(osSelecionadasBaixa)}
          disabled={osSelecionadasBaixa.length === 0 || loadingOrdens || cobrancasDesatualizadas || validandoSelecao || carregandoGrupo}
          className="inline-flex items-center gap-2 px-3 py-2 text-sm bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50"
        >
          <CheckCircle className="w-4 h-4" />
          Receber selecionadas
          {osSelecionadasBaixa.length > 0 ? ` (${osSelecionadasBaixa.length})` : ""}
        </button>
      </div>
    
      <div className="p-4 border-b bg-white">
        <div className="flex items-center justify-between mb-1">
          <label className="text-sm font-medium text-gray-700">Mensagem da cobranca (modelo unico)</label>
          <button
            onClick={restaurarModeloMensagem}
            className="text-xs text-blue-600 hover:text-blue-700"
          >
            Restaurar padrao
          </button>
        </div>
        <p className="text-xs text-gray-500 mb-2">
          Campos automaticos: <code>{"{{destinatario}}"}</code> ou <code>________</code> destinatario,{" "}
          <code>{"{{data}}"}</code>, <code>{"{{lista_os}}"}</code> e <code>{"{{total_pendente}}"}</code>.
        </p>
        <div className="flex flex-wrap gap-2 mb-2">
          {PLACEHOLDERS_MENSAGEM_COBRANCA.map((item) => (
            <button
              key={item.valor}
              type="button"
              onClick={() => inserirPlaceholderNoModelo(item.valor)}
              className="px-2.5 py-1 text-xs rounded-full border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
              title={`Inserir ${item.valor}`}
            >
              {item.label}: <span className="font-mono">{item.valor}</span>
            </button>
          ))}
        </div>
        <textarea
          ref={textareaMensagemRef}
          rows={6}
          value={mensagemCobrancaModelo}
          onChange={(e) => setMensagemCobrancaModelo(e.target.value)}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white"
        />
      </div>
    
      <nav aria-label="Paginacao de cobrancas" className="flex items-center justify-between gap-3 p-4">
        <button disabled={loadingOrdens || cobrancasDesatualizadas || validandoSelecao || paginaAtualCobrancas === 0}
          onClick={() => setPaginaCobrancas({ chave: chaveOrdens, numero: paginaAtualCobrancas - 1 })}>Anterior</button>
        <span>Pagina {paginaAtualCobrancas + 1} de {Math.max(1, Math.ceil(totalGrupos / 50))} — ate 50 destinatarios por pagina</span>
        <button disabled={loadingOrdens || cobrancasDesatualizadas || validandoSelecao || falhasCarregamento.includes("Cobrancas") || (paginaAtualCobrancas + 1) * 50 >= totalGrupos}
          onClick={() => setPaginaCobrancas({ chave: chaveOrdens, numero: paginaAtualCobrancas + 1 })}>Proxima</button>
        <button disabled={loadingOrdens} onClick={() => void recarregarCobrancas()}>Atualizar destinatarios</button>
      </nav>
      {falhasCarregamento.includes("Cobrancas") ? <p role="alert" className="p-4 text-red-700">Falha ao carregar destinatarios. Use Atualizar destinatarios para tentar novamente.</p> :
        loadingOrdens || cobrancasDesatualizadas ? <p className="p-4">Carregando destinatarios...</p> :
        gruposRemotos.length === 0 ? <p className="p-4">Nenhuma cobranca encontrada para os filtros atuais</p> :
        <div className="p-4 space-y-2">
          {gruposRemotos.map((grupo) => {
            const expandido = grupoAberto === grupo.chave;
            const detalhesId = `cobrancas-detalhes-${grupo.chave.replace(/[^a-zA-Z0-9_-]/g, "-")}`;
            const grupoDetalhado = gruposCobrancaDestinatario.find(
              (detalhe) => detalhe.chave === grupo.chave
            );
            const ordensPendentes = grupoDetalhado?.ordens.filter(
              (os) => os.status === "Pendente"
            ) || [];
    
            return (
              <section
                key={grupo.chave}
                aria-label={`Cobrancas de ${grupo.nome_destinatario}`}
                className="overflow-hidden rounded-lg border border-gray-200 bg-white"
              >
                <div className="flex items-center justify-between gap-3 p-3">
                  <span>
                    {grupo.nome_destinatario} — {grupo.quantidade_os} pendente(s) de {grupo.quantidade_total} OS — {formatarValor(grupo.total_pendente)}
                  </span>
                  <button
                    type="button"
                    aria-controls={detalhesId}
                    aria-expanded={expandido}
                    aria-label={`${expandido ? "Fechar" : "Abrir"} destinatario ${grupo.nome_destinatario}`}
                    disabled={validandoSelecao}
                    onClick={() => expandido ? fecharGrupo() : void abrirDetalhesGrupo(grupo)}
                    className="inline-flex items-center gap-2 text-right text-sm font-medium text-gray-700 hover:text-gray-950 disabled:opacity-50"
                  >
                    {expandido ? "Fechar destinatario" : "Abrir destinatario"} {grupo.nome_destinatario}
                    <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${expandido ? "rotate-180" : ""}`} />
                  </button>
                </div>
    
                {expandido && (
                  <div id={detalhesId} className="border-t border-amber-200 bg-amber-50/30">
                    {carregandoGrupo ? (
                      <p role="status" className="p-4 text-sm text-gray-600">
                        Carregando as OS pendentes deste destinatario; as acoes aguardam a conferencia.
                      </p>
                    ) : erroGrupo ? (
                      <div role="alert" className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm text-red-700">
                        <span>{erroGrupo}</span>
                        <button
                          type="button"
                          onClick={() => void abrirDetalhesGrupo(grupo)}
                          className="rounded-lg border border-red-200 bg-white px-3 py-1.5 font-medium hover:bg-red-50"
                        >
                          Tentar novamente
                        </button>
                      </div>
                    ) : grupoDetalhado ? (
                      <fieldset disabled={validandoSelecao}>
                        <legend className="sr-only">OS pendentes de {grupo.nome_destinatario}</legend>
                        <div className="flex flex-col gap-3 border-b border-amber-100 p-4 lg:flex-row lg:items-center lg:justify-between">
                          <div>
                            <p className="text-xs text-gray-500">
                              {grupoDetalhado.tipo_destinatario === "veterinario"
                                ? "Veterinario parceiro"
                                : grupoDetalhado.tipo_destinatario === "tutor"
                                  ? "Atendimento domiciliar"
                                  : "Clinica parceira"}
                            </p>
                            <p className="text-xs text-gray-500">
                              Contato: {grupoDetalhado.telefone_destinatario || grupoDetalhado.email_destinatario || "nao informado"}
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <button
                              onClick={() => abrirRecebimentoLoteOS(ordensPendentes.map((os) => os.id))}
                              disabled={ordensPendentes.length === 0}
                              className="flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-sm text-white hover:bg-emerald-700 disabled:opacity-50"
                            >
                              <CheckCircle className="h-4 w-4" />
                              Receber pendentes
                            </button>
                            <button
                              onClick={() => baixarRelatorioPendenciasPDF(grupoDetalhado)}
                              className="flex items-center gap-1 rounded-lg bg-blue-100 px-3 py-1.5 text-sm text-blue-700 hover:bg-blue-200"
                            >
                              <FileText className="h-4 w-4" />
                              Baixar PDF
                            </button>
                            <button
                              onClick={() => copiarMensagemCobranca(grupoDetalhado)}
                              className="flex items-center gap-1 rounded-lg bg-gray-100 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-200"
                            >
                              <Copy className="h-4 w-4" />
                              Copiar mensagem
                            </button>
                            <button
                              onClick={() => void enviarCobrancaWhatsApp(grupoDetalhado)}
                              disabled={
                                enviandoWhatsAppOficialGrupoKey === grupoDetalhado.chave ||
                                ordensPendentes.some((os) => enviandoWhatsAppOficialOsId === os.id)
                              }
                              className="flex items-center gap-1 rounded-lg bg-green-600 px-3 py-1.5 text-sm text-white hover:bg-green-700 disabled:opacity-50"
                            >
                              <MessageCircle className="h-4 w-4" />
                              {enviandoWhatsAppOficialGrupoKey === grupoDetalhado.chave ? "Enviando..." : "Enviar FortCordis"}
                            </button>
                          </div>
                        </div>
    
                        {ordensPendentes.length === 0 ? (
                          <p className="p-4 text-sm text-gray-500">Nenhuma OS pendente para este destinatario.</p>
                        ) : (
                          <div className="divide-y divide-gray-100 bg-white">
                            {ordensPendentes.map((os) => (
                              <div key={os.id} id={`os-row-${os.id}`} className={`p-4 ${osHighlightId === os.id ? "bg-amber-50 ring-2 ring-amber-200" : ""}`}>
                                <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
                                  <div className="flex items-center gap-3">
                                    <input
                                      type="checkbox"
                                      checked={osSelecionadasBaixa.includes(os.id)}
                                      onChange={() => toggleSelecaoBaixaOS(os.id)}
                                      className="h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                                      title="Selecionar para baixa em lote"
                                    />
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-100">
                                      <FileText className="h-5 w-5 text-blue-600" />
                                    </div>
                                  </div>
                                  <div className="min-w-0 flex-1 space-y-2">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="text-sm font-semibold text-gray-900">
                                        {formatarDataHoraCurta(os.data_atendimento)}
                                      </span>
                                      <span className={`rounded-full px-2 py-0.5 text-xs ${getStatusColor(statusExibidoOS(os))}`}>
                                        {getStatusIcon(statusExibidoOS(os))}
                                        <span className="ml-1">{statusExibidoOS(os)}</span>
                                      </span>
                                      <span className="rounded bg-blue-100 px-2 py-0.5 text-xs text-blue-700">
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
                                      <p className="line-clamp-2 text-xs text-gray-500">Obs: {os.observacoes}</p>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-3 lg:ml-2">
                                    <div className="min-w-[120px] text-right">
                                      <p className="font-bold text-gray-900">{formatarValor(valorEmAbertoOS(os))}</p>
                                      {Number(os.valor_recebido || 0) > 0 && (
                                        <p className="text-xs text-emerald-700">Recebido: {formatarValor(Number(os.valor_recebido || 0))}</p>
                                      )}
                                      {(os.desconto || 0) > 0 && (
                                        <p className="text-xs text-gray-400">Desc: {formatarValor(os.desconto)}</p>
                                      )}
                                    </div>
                                    <div className="flex flex-wrap justify-end gap-2">
                                      <button
                                        onClick={() => handlePagarOS(os)}
                                        className="flex items-center gap-1 rounded-lg bg-green-600 px-3 py-1.5 text-sm text-white hover:bg-green-700"
                                      >
                                        <CheckCircle className="h-4 w-4" />
                                        Receber
                                      </button>
                                      <button
                                        onClick={() => handleEditarOS(os)}
                                        disabled={Number(os.valor_recebido || 0) > 0}
                                        className="flex items-center gap-1 rounded-lg bg-blue-100 px-3 py-1.5 text-sm text-blue-700 hover:bg-blue-200"
                                      >
                                        <Edit className="h-4 w-4" />
                                        Editar
                                      </button>
                                      <button
                                        onClick={() => void abrirAjusteValorOS(os)}
                                        disabled={Number(os.valor_recebido || 0) > 0}
                                        aria-label={`Ajustar valor da OS ${os.numero_os}`}
                                        className="flex items-center gap-1 rounded-lg bg-amber-100 px-3 py-1.5 text-sm text-amber-800 hover:bg-amber-200"
                                      >
                                        <DollarSign className="h-4 w-4" />
                                        Ajustar valor
                                      </button>
                                      {Number(os.valor_recebido || 0) > 0 && (
                                        <button
                                          onClick={() => abrirDesfazerRecebimentoOS(os)}
                                          className="flex items-center gap-1 rounded-lg bg-amber-100 px-3 py-1.5 text-sm text-amber-800 hover:bg-amber-200"
                                          title="Desfazer todos os recebimentos desta OS"
                                        >
                                          <Undo2 className="h-4 w-4" />
                                          Desfazer
                                        </button>
                                      )}
                                      <button
                                        onClick={() => handleExcluirOS(os)}
                                        disabled={Number(os.valor_recebido || 0) > 0}
                                        className="rounded p-1.5 text-red-600 hover:bg-red-50"
                                        aria-label={`Excluir OS ${os.numero_os}`}
                                      >
                                        <Trash2 className="h-4 w-4" />
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </fieldset>
                    ) : (
                      <p className="p-4 text-sm text-gray-500">Nenhuma OS pendente para este destinatario.</p>
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>}
    </div>
  );
}
