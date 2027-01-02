"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "../layout-dashboard";
import api from "@/lib/axios";
import { loadStableCatalog } from "@/lib/stable-catalog-cache";
import { normalizarCoordenadaOpcional } from "@/lib/coordinates";
import {
  createAgendaCatalogLoader,
  executarCargasAuxiliaresAgenda,
  extrairIdsAgendamentosVisiveis,
  normalizarOpcoesFiltroAgenda,
  type AgendaCatalogLoader,
} from "@/lib/agenda-loading";
import { montarToastAgendaRealtime } from "@/lib/agenda-realtime-toast";
import { useAgendaRealtime, type AgendaRealtimePayload } from "@/lib/useAgendaRealtime";
import {
  AgendaExcecaoConfig,
  AgendaFeriadoConfig,
  AgendaSemanalConfig,
  DEFAULT_AGENDA_SEMANAL,
  horarioParaMinutos,
  normalizarAgendaExcecoes,
  normalizarAgendaFeriados,
  normalizarAgendaSemanal,
  obterExcecaoData,
  obterJornadaDia,
  slotDentroDaJornada,
} from "@/lib/agenda-config";
import {
  getLaudoEditPath,
  TIPO_LAUDO_ELETROCARDIOGRAMA,
  TIPO_LAUDO_PRESSAO_ARTERIAL,
  TIPO_LAUDO_ULTRASSOM_ABDOMINAL,
} from "@/lib/laudos";
import { baixarLaudoPdf as baixarLaudoPdfUtil, baixarLaudoPdfOriginal } from "@/lib/laudo-pdf";
import {
  AGENDA_STATUS_LIST,
  FORMA_PAGAMENTO_FALLBACK,
  FORMA_PAGAMENTO_PADRAO,
  normalizarCodigoFormaPagamento,
  type AgendaStatus,
  type FormaPagamentoConfig,
  osEstaPaga,
} from "@/lib/agenda-shared-actions";
import {
  DEFAULT_AGENDA_ROTA_REGRAS,
  normalizarAgendaRotaRegras,
  type AgendaRotaRenderingPolicyConfig,
} from "@/lib/agenda-route-rules";
import {
  PRAZO_REABILITACAO_HORAS_MAX,
  PRAZO_REABILITACAO_HORAS_MIN,
  PRAZO_REABILITACAO_HORAS_PADRAO,
  normalizarPrazoReabilitacaoHoras,
} from "@/lib/agenda-reabilitar-reserva";
import { consultarSaldoCreditoCliente } from "@/lib/credito-cliente";
import {
  montarGoogleMapsDestinoLocal,
  montarWazeDestinoLocal,
  type WazeDestinoLocal,
} from "@/lib/waze";
import { 
  Calendar, Clock, X,
  CheckCircle2, PlayCircle, CheckCircle, XCircle, AlertCircle,
} from "lucide-react";
import NovoAgendamentoModal from "./NovoAgendamentoModal";
import type { PedidoAgenda } from "@/lib/whatsapp-pedido-agenda";
import ClienteInfoModal from "./ClienteInfoModal";
import { useFortinho } from "@/components/fortinho/FortinhoProvider";
import type {
  Agendamento,
  LaudoVinculado,
  LaudosVinculadosPorAgendamento,
  OrdemServicoResumo,
  ClinicaEndereco,
  TutorEndereco,
  FiltroOption,
  PagamentoRecebimentoItem,
  ResumoFinanceiroAgenda,
  ToastRealtimeData,
  CarregarAgendamentosOptions,
  AgendaListaStatusDia,
  StatusType,
  ModoVisualizacao,
  ReservaPrazoEstado,
} from "./tipos";
import {
  toDateInput,
  parseDateInput,
  toTimeInput,
  parseAgendamentoInicioLocal,
  parseAgendamentoFimLocal,
  inicioDaSemana,
  gerarSlots,
  gerarDatasNoPeriodo,
  hojeLocal,
  isDateInputValida,
  isModoVisualizacaoValido,
  obterEstadoPrazoReserva,
  gerarPagamentoId,
  toMoneyInput,
  parseMoneyValue,
  criarIdempotencyKeyWhatsApp,
  SLOT_INTERVALO_PADRAO_MIN,
} from "./utilitarios";
import ModalConfirmarExclusao from "./componentes/ModalConfirmarExclusao";
import ModalOSGerada from "./componentes/ModalOSGerada";
import ModalReabilitarReserva from "./componentes/ModalReabilitarReserva";
import ModalReceberPagamento from "./componentes/ModalReceberPagamento";
import ModalTipoHorario from "./componentes/ModalTipoHorario";
import AvisoReservasEmAlerta from "./componentes/AvisoReservasEmAlerta";
import CabecalhoAgenda from "./componentes/CabecalhoAgenda";
import CardsResumoAgenda from "./componentes/CardsResumoAgenda";
import FiltrosAgenda from "./componentes/FiltrosAgenda";
import ListaAgendamentos from "./componentes/ListaAgendamentos";
import PanoramicaAgenda from "./componentes/PanoramicaAgenda";
import ResumoFinanceiroAdmin from "./componentes/ResumoFinanceiroAdmin";


export default function AgendaPage() {
  const [agendamentos, setAgendamentos] = useState<Agendamento[]>([]);
  const [agoraReservas, setAgoraReservas] = useState(() => Date.now());
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState("");
  const [modoVisualizacao, setModoVisualizacao] = useState<ModoVisualizacao>("lista");
  const [filtroStatus, setFiltroStatus] = useState<string>("todos");
  const [filtroData, setFiltroData] = useState<string>(() => hojeLocal());
  const [filtroPeriodoInicio, setFiltroPeriodoInicio] = useState<string>(() => hojeLocal());
  const [filtroPeriodoFim, setFiltroPeriodoFim] = useState<string>(() => hojeLocal());
  const [filtroPacienteNome, setFiltroPacienteNome] = useState("");
  const [filtroTutorNome, setFiltroTutorNome] = useState("");
  const [filtroOrigemAtendimento, setFiltroOrigemAtendimento] = useState<string>("todos");
  const [filtroClinicaId, setFiltroClinicaId] = useState<string>("todos");
  const [filtroServicoId, setFiltroServicoId] = useState<string>("todos");
  const [busca, setBusca] = useState("");
  const [pedidoWhatsApp, setPedidoWhatsApp] = useState<PedidoAgenda | null>(null);
  const [modalAberto, setModalAberto] = useState(false);
  const [agendamentoEditando, setAgendamentoEditando] = useState<Agendamento | null>(null);
  const [slotSelecionado, setSlotSelecionado] = useState<{ data: string; hora: string } | null>(null);
  const [confirmando, setConfirmando] = useState<{ id: number; acao: string } | null>(null);
  const [clienteModalAlvo, setClienteModalAlvo] = useState<{ pacienteId?: number; tutorId?: number } | null>(null);
  const [atualizandoStatus, setAtualizandoStatus] = useState<number | null>(null);
  const [modalTipoHorario, setModalTipoHorario] = useState<{ id: number; status: StatusType } | null>(null);
  const [tipoHorario, setTipoHorario] = useState<"comercial" | "plantao">("comercial");
  const [modalReabilitarReserva, setModalReabilitarReserva] = useState<Agendamento | null>(null);
  const [prazoReabilitacaoHoras, setPrazoReabilitacaoHoras] = useState<string>(
    String(PRAZO_REABILITACAO_HORAS_PADRAO)
  );
  const [reabilitandoReservaId, setReabilitandoReservaId] = useState<number | null>(null);
  const [osGerada, setOsGerada] = useState<{ numero_os: string; valor_final: number } | null>(null);
  const [laudosVinculados, setLaudosVinculados] = useState<LaudosVinculadosPorAgendamento>({});
  const [ordensServicoPorAgendamento, setOrdensServicoPorAgendamento] = useState<Record<number, OrdemServicoResumo>>({});
  const [modalPagamentoAberto, setModalPagamentoAberto] = useState(false);
  const [formasPagamentoDisponiveis, setFormasPagamentoDisponiveis] = useState<FormaPagamentoConfig[]>(FORMA_PAGAMENTO_FALLBACK);
  const [carregandoFormasPagamento, setCarregandoFormasPagamento] = useState(false);
  const [pagamentosRecebimento, setPagamentosRecebimento] = useState<PagamentoRecebimentoItem[]>([]);
  const [dataRecebimentoPagamento, setDataRecebimentoPagamento] = useState<string>(() => hojeLocal());
  const [destinoCreditoExcedente, setDestinoCreditoExcedente] = useState<"cliente" | "clinica" | "nenhum">("cliente");
  const [agendamentoPagamentoId, setAgendamentoPagamentoId] = useState<number | null>(null);
  const [recebendoPagamentoId, setRecebendoPagamentoId] = useState<number | null>(null);
  const [saldoCreditoClientePagamento, setSaldoCreditoClientePagamento] = useState(0);
  const [carregandoSaldoCreditoPagamento, setCarregandoSaldoCreditoPagamento] = useState(false);
  const [erroSaldoCreditoPagamento, setErroSaldoCreditoPagamento] = useState("");
  const [usarCreditoClientePagamento, setUsarCreditoClientePagamento] = useState(false);
  const [baixandoCredito, setBaixandoCredito] = useState(false);
  const [valorCreditoUtilizadoPagamento, setValorCreditoUtilizadoPagamento] = useState("0.00");
  const [descontoPagamento, setDescontoPagamento] = useState("0.00");
  const [enviarReciboPdfWhatsAppAposRecebimento, setEnviarReciboPdfWhatsAppAposRecebimento] = useState(false);
  const [clinicasEndereco, setClinicasEndereco] = useState<Record<number, ClinicaEndereco>>({});
  const [tutoresEndereco, setTutoresEndereco] = useState<Record<number, TutorEndereco>>({});
  const [agendaSemanal, setAgendaSemanal] = useState<AgendaSemanalConfig>(() =>
    normalizarAgendaSemanal(DEFAULT_AGENDA_SEMANAL)
  );
  const [agendaFeriados, setAgendaFeriados] = useState<AgendaFeriadoConfig[]>([]);
  const [agendaExcecoes, setAgendaExcecoes] = useState<AgendaExcecaoConfig[]>([]);
  const [renderingPolicy, setRenderingPolicy] = useState<AgendaRotaRenderingPolicyConfig>(
    DEFAULT_AGENDA_ROTA_REGRAS.rendering_policy
  );
  const [isAdmin, setIsAdmin] = useState(false);
  const [resumoFinanceiro, setResumoFinanceiro] = useState<ResumoFinanceiroAgenda | null>(null);
  const [carregandoResumoFinanceiro, setCarregandoResumoFinanceiro] = useState(false);
  const [erroResumoFinanceiro, setErroResumoFinanceiro] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [mensagemRealtime, setMensagemRealtime] = useState("");
  const [toastRealtime, setToastRealtime] = useState<ToastRealtimeData | null>(null);
  const [opcoesClinicas, setOpcoesClinicas] = useState<FiltroOption[]>([]);
  const [opcoesServicos, setOpcoesServicos] = useState<FiltroOption[]>([]);
  const [carregandoClinicasFiltro, setCarregandoClinicasFiltro] = useState(false);
  const [carregandoServicosFiltro, setCarregandoServicosFiltro] = useState(false);
  const clinicasFiltroLoaderRef = useRef<AgendaCatalogLoader | null>(null);
  const servicosFiltroLoaderRef = useRef<AgendaCatalogLoader | null>(null);
  const realtimeRefreshTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastRealtimeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const agendaLoadSequenceRef = useRef(0);
  const relatedLoadSequenceRef = useRef(0);
  const financialSummaryLoadSequenceRef = useRef(0);
  const router = useRouter();
  const fortinho = useFortinho();
  const filtrosIniciaisAplicadosRef = useRef(false);

  useEffect(() => {
    if (!authChecked) return;
    const id = new URLSearchParams(window.location.search).get("pedido_whatsapp");
    if (!id || !/^[1-9][0-9]*$/.test(id)) return;
    let active = true;
    const controller = new AbortController();
    api.get<PedidoAgenda>(`/whatsapp/bot/solicitacoes/${id}/preparar-agendamento`, { signal: controller.signal })
      .then(({ data }) => {
        if (!active) return;
        setPedidoWhatsApp(data); setAgendamentoEditando(null); setSlotSelecionado(null); setModalAberto(true);
      }).catch((error) => {
        if (active) setErro(error?.response?.data?.detail || "Não foi possível preparar o pedido. Volte à fila e tente novamente.");
      });
    return () => { active = false; controller.abort(); };
  }, [authChecked]);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setAgoraReservas(Date.now());
    }, 30_000);
    return () => window.clearInterval(intervalId);
  }, []);

  useEffect(() => {
    if (filtrosIniciaisAplicadosRef.current) return;

    if (typeof window === "undefined") return;
    const urlParams = new URLSearchParams(window.location.search);
    const dataQuery = urlParams.get("data");
    const visaoQuery = urlParams.get("visao");
    const statusQuery = urlParams.get("status");
    const origemQuery = urlParams.get("origem_atendimento") || urlParams.get("origem");

    if (isDateInputValida(dataQuery)) {
      setFiltroData(dataQuery);
      setFiltroPeriodoInicio(dataQuery);
      setFiltroPeriodoFim(dataQuery);
    }

    if (isModoVisualizacaoValido(visaoQuery)) {
      setModoVisualizacao(visaoQuery);
    }

    if (statusQuery) {
      const statusNormalizado = statusQuery.trim();
      const statusEhValido = statusNormalizado === "todos" || AGENDA_STATUS_LIST.includes(statusNormalizado as AgendaStatus);
      if (statusEhValido) {
        setFiltroStatus(statusNormalizado);
      }
    }

    if (
      origemQuery === "todos" ||
      origemQuery === "clinica_parceira" ||
      origemQuery === "domiciliar"
    ) {
      setFiltroOrigemAtendimento(origemQuery);
    }

    filtrosIniciaisAplicadosRef.current = true;
  }, []);

  const carregarFormasPagamento = useCallback(async () => {
    try {
      setCarregandoFormasPagamento(true);
      const response = await api.get("/financeiro/formas-pagamento", {
        params: {
          apenas_ativas: true,
          limit: 200,
        },
      });
      const items = Array.isArray(response.data?.items) ? response.data.items : [];
      if (items.length > 0) {
        const normalizados: FormaPagamentoConfig[] = items.map((item: any) => ({
          id: Number(item.id),
          codigo: normalizarCodigoFormaPagamento(item.codigo),
          nome: String(item.nome || item.codigo || "Forma de pagamento"),
          tipo: item.tipo,
          adquirente: item.adquirente ?? null,
          bandeira_id: item.bandeira_id ?? null,
          bandeira_nome: item.bandeira_nome ?? null,
          taxa_percentual: Number(item.taxa_percentual || 0),
          taxa_fixa: Number(item.taxa_fixa || 0),
          ativo: Boolean(item.ativo ?? true),
        }));
        setFormasPagamentoDisponiveis(normalizados);
        return;
      }
      setFormasPagamentoDisponiveis(FORMA_PAGAMENTO_FALLBACK);
    } catch (error) {
      console.error("Erro ao carregar formas de pagamento:", error);
      setFormasPagamentoDisponiveis(FORMA_PAGAMENTO_FALLBACK);
    } finally {
      setCarregandoFormasPagamento(false);
    }
  }, []);

  useEffect(() => {
    void carregarFormasPagamento();
  }, [carregarFormasPagamento]);

  const osPagamentoAtual = agendamentoPagamentoId
    ? ordensServicoPorAgendamento[agendamentoPagamentoId]
    : undefined;
  const agendamentoPagamentoAtual = agendamentoPagamentoId
    ? agendamentos.find((item) => item.id === agendamentoPagamentoId) || null
    : null;

  useEffect(() => {
    if (!modalPagamentoAberto || !agendamentoPagamentoAtual) {
      setSaldoCreditoClientePagamento(0);
      setCarregandoSaldoCreditoPagamento(false);
      setErroSaldoCreditoPagamento("");
      return;
    }

    const pacienteId = Number(agendamentoPagamentoAtual.paciente_id || 0);
    if (!Number.isFinite(pacienteId) || pacienteId <= 0) {
      setSaldoCreditoClientePagamento(0);
      setCarregandoSaldoCreditoPagamento(false);
      setErroSaldoCreditoPagamento("");
      return;
    }

    let ativo = true;
    setCarregandoSaldoCreditoPagamento(true);
    setErroSaldoCreditoPagamento("");

    (async () => {
      try {
        const saldo = await consultarSaldoCreditoCliente({ pacienteId });
        if (!ativo) return;
        setSaldoCreditoClientePagamento(saldo > 0 ? saldo : 0);
      } catch (error) {
        console.error("Erro ao consultar credito do cliente no recebimento:", error);
        if (!ativo) return;
        setSaldoCreditoClientePagamento(0);
        setErroSaldoCreditoPagamento("Nao foi possivel consultar o credito do cliente.");
      } finally {
        if (!ativo) return;
        setCarregandoSaldoCreditoPagamento(false);
      }
    })();

    return () => {
      ativo = false;
    };
  }, [agendamentoPagamentoAtual, modalPagamentoAberto]);

  const abrirAgendaFullCalendar = useCallback(() => {
    const params = new URLSearchParams();
    const dataBase =
      modoVisualizacao === "lista"
        ? filtroPeriodoInicio || filtroData || hojeLocal()
        : filtroData || hojeLocal();

    params.set("data", dataBase);
    if (filtroStatus !== "todos") {
      params.set("status", filtroStatus);
    }
    if (filtroOrigemAtendimento !== "todos") {
      params.set("origem_atendimento", filtroOrigemAtendimento);
    }
    router.push(`/agenda/fullcalendar?${params.toString()}`);
  }, [filtroData, filtroOrigemAtendimento, filtroPeriodoInicio, filtroStatus, modoVisualizacao, router]);

  const periodoConsulta = useMemo(() => {
    const dataBase = filtroData || hojeLocal();

    if (modoVisualizacao === "panoramica-semana") {
      const inicioSemana = inicioDaSemana(dataBase);
      const inicio = toDateInput(inicioSemana);
      const fimSemana = new Date(inicioSemana);
      fimSemana.setDate(fimSemana.getDate() + 6);
      const fim = toDateInput(fimSemana);
      return { inicio, fim };
    }

    if (modoVisualizacao === "panoramica-dia") {
      return { inicio: dataBase, fim: dataBase };
    }

    if (modoVisualizacao === "lista") {
      const inicioPeriodo = filtroPeriodoInicio || dataBase;
      const fimPeriodo = filtroPeriodoFim || inicioPeriodo;
      if (inicioPeriodo <= fimPeriodo) {
        return { inicio: inicioPeriodo, fim: fimPeriodo };
      }
      return { inicio: fimPeriodo, fim: inicioPeriodo };
    }

    if (filtroData) {
      return { inicio: filtroData, fim: filtroData };
    }

    return { inicio: "", fim: "" };
  }, [filtroData, filtroPeriodoFim, filtroPeriodoInicio, modoVisualizacao]);

  const alertasAgendaLista = useMemo<AgendaListaStatusDia[]>(() => {
    if (modoVisualizacao !== "lista") return [];
    const diasPeriodo = gerarDatasNoPeriodo(periodoConsulta.inicio, periodoConsulta.fim);
    if (diasPeriodo.length === 0) return [];

    const alertas: AgendaListaStatusDia[] = [];

    for (const dataIso of diasPeriodo) {
      const jornada = obterJornadaDia(dataIso, agendaSemanal, agendaFeriados, agendaExcecoes);
      const excecao = obterExcecaoData(dataIso, agendaExcecoes);

      if (jornada.fechado) {
        alertas.push({
          data: dataIso,
          tipo: "fechada",
          inicio: jornada.inicio,
          fim: jornada.fim,
          motivo: jornada.motivo || "Agenda fechada",
        });
        continue;
      }

      if (excecao?.ativo) {
        alertas.push({
          data: dataIso,
          tipo: "janela-especial",
          inicio: jornada.inicio,
          fim: jornada.fim,
          motivo: excecao.motivo || "Janela especial de atendimento",
        });
      }
    }

    return alertas;
  }, [agendaExcecoes, agendaFeriados, agendaSemanal, modoVisualizacao, periodoConsulta.fim, periodoConsulta.inicio]);

  const usuarioEhAdmin = () => {
    if (typeof window === "undefined") return false;
    const userData = localStorage.getItem("user");
    const token = localStorage.getItem("token");

    try {
      if (userData) {
        const user = JSON.parse(userData);
        const papeisUser: unknown[] = Array.isArray(user?.papeis) ? user.papeis : [];
        if (papeisUser.some((papel: unknown) => String(papel || "").trim().toLowerCase() === "admin")) {
          return true;
        }
      }

      if (token) {
        const partes = token.split(".");
        if (partes.length >= 2) {
          const base64Url = partes[1];
          const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
          const normalizado = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
          const payloadStr = atob(normalizado);
          const payload = JSON.parse(payloadStr);
          const papeisToken: unknown[] = Array.isArray(payload?.papeis) ? payload.papeis : [];
          if (papeisToken.some((papel: unknown) => String(papel || "").trim().toLowerCase() === "admin")) {
            return true;
          }
        }
      }

      return false;
    } catch {
      return false;
    }
  };

  const carregarConfiguracaoAgenda = async () => {
    try {
      // Usa endpoint do modulo agenda para nao depender da permissao de "configuracoes".
      const response = await api.get("/agenda/configuracao");
      setAgendaSemanal(normalizarAgendaSemanal(response.data?.agenda_semanal));
      setAgendaFeriados(normalizarAgendaFeriados(response.data?.agenda_feriados));
      setAgendaExcecoes(normalizarAgendaExcecoes(response.data?.agenda_excecoes));
      const regrasRota = normalizarAgendaRotaRegras(response.data?.agenda_rota_regras);
      setRenderingPolicy(regrasRota.rendering_policy);
    } catch (error: any) {
      try {
        // Compatibilidade com backend legado sem /agenda/configuracao.
        if (error?.response?.status === 404) {
          const fallback = await api.get("/configuracoes");
          setAgendaSemanal(normalizarAgendaSemanal(fallback.data?.agenda_semanal));
          setAgendaFeriados(normalizarAgendaFeriados(fallback.data?.agenda_feriados));
          setAgendaExcecoes(normalizarAgendaExcecoes(fallback.data?.agenda_excecoes));
          const regrasRota = normalizarAgendaRotaRegras(fallback.data?.agenda_rota_regras);
          setRenderingPolicy(regrasRota.rendering_policy);
          return;
        }
      } catch (fallbackError) {
        console.error("Erro no fallback de configuracao da agenda:", fallbackError);
      }

      console.error("Erro ao carregar configuracao da agenda:", error);
      setAgendaSemanal(normalizarAgendaSemanal(DEFAULT_AGENDA_SEMANAL));
      setAgendaFeriados([]);
      setAgendaExcecoes([]);
      setRenderingPolicy(DEFAULT_AGENDA_ROTA_REGRAS.rendering_policy);
    }
  };

  const carregarOpcoesClinicasFiltro = () => {
    if (!clinicasFiltroLoaderRef.current) {
      clinicasFiltroLoaderRef.current = createAgendaCatalogLoader({
        request: async () => {
          const payload = await loadStableCatalog({
            catalog: "clinicas",
            variant: "limit=1000",
            load: () => api.get("/clinicas?limit=1000").then((response) => response.data),
          });
          return normalizarOpcoesFiltroAgenda(payload);
        },
        onSuccess: setOpcoesClinicas,
        onLoadingChange: setCarregandoClinicasFiltro,
        onError: (error) => console.error("Erro ao carregar clinicas do filtro da agenda:", error),
      });
    }
    return clinicasFiltroLoaderRef.current.load();
  };

  const carregarOpcoesServicosFiltro = () => {
    if (!servicosFiltroLoaderRef.current) {
      servicosFiltroLoaderRef.current = createAgendaCatalogLoader({
        request: async () => {
          const payload = await loadStableCatalog({
            catalog: "servicos",
            variant: "limit=1000",
            load: () => api.get("/servicos?limit=1000").then((response) => response.data),
          });
          return normalizarOpcoesFiltroAgenda(payload);
        },
        onSuccess: setOpcoesServicos,
        onLoadingChange: setCarregandoServicosFiltro,
        onError: (error) => console.error("Erro ao carregar servicos do filtro da agenda:", error),
      });
    }
    return servicosFiltroLoaderRef.current.load();
  };

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/");
      return;
    }
    setIsAdmin(usuarioEhAdmin());
    setAuthChecked(true);
    carregarAgendamentos({ includeResumo: false });
  }, [router, periodoConsulta.inicio, periodoConsulta.fim]);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;
    carregarConfiguracaoAgenda();
  }, [router]);

  useEffect(() => {
    if (!authChecked) return;
    if (modoVisualizacao !== "lista") {
      financialSummaryLoadSequenceRef.current += 1;
      setResumoFinanceiro(null);
      setCarregandoResumoFinanceiro(false);
      setErroResumoFinanceiro(false);
      return;
    }
    carregarResumoFinanceiro();
  }, [
    isAdmin,
    modoVisualizacao,
    periodoConsulta.inicio,
    periodoConsulta.fim,
    filtroOrigemAtendimento,
    filtroClinicaId,
    filtroServicoId,
    filtroPacienteNome,
    filtroTutorNome,
    authChecked,
  ]);

  useEffect(() => {
    return () => {
      if (realtimeRefreshTimeoutRef.current) {
        clearTimeout(realtimeRefreshTimeoutRef.current);
        realtimeRefreshTimeoutRef.current = null;
      }
      if (toastRealtimeTimeoutRef.current) {
        clearTimeout(toastRealtimeTimeoutRef.current);
        toastRealtimeTimeoutRef.current = null;
      }
    };
  }, []);

  const carregarAgendamentos = async ({
    includeRelated = true,
    includeResumo = true,
  }: CarregarAgendamentosOptions = {}) => {
    const loadSequence = ++agendaLoadSequenceRef.current;
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (periodoConsulta.inicio && periodoConsulta.fim) {
        params.append("data_inicio", periodoConsulta.inicio);
        params.append("data_fim", periodoConsulta.fim);
      }
      if (filtroClinicaId !== "todos") {
        params.append("clinica_id", filtroClinicaId);
      }
      if (filtroOrigemAtendimento !== "todos") {
        params.append("origem_atendimento", filtroOrigemAtendimento);
      }
      if (filtroServicoId !== "todos") {
        params.append("servico_id", filtroServicoId);
      }
      const pacienteNome = filtroPacienteNome.trim();
      if (pacienteNome) {
        params.append("paciente_nome", pacienteNome);
      }
      const tutorNome = filtroTutorNome.trim();
      if (tutorNome) {
        params.append("tutor_nome", tutorNome);
      }

      const response = await api.get(`/agenda?${params.toString()}`);
      if (loadSequence !== agendaLoadSequenceRef.current) return;
      const items = response.data.items || [];
      setAgendamentos(items);
      if (response.data?.agenda_semanal) {
        setAgendaSemanal(normalizarAgendaSemanal(response.data.agenda_semanal));
      }
      if (response.data?.agenda_feriados) {
        setAgendaFeriados(normalizarAgendaFeriados(response.data.agenda_feriados));
      }
      if (response.data?.agenda_excecoes) {
        setAgendaExcecoes(normalizarAgendaExcecoes(response.data.agenda_excecoes));
      }
      if (response.data?.agenda_rota_regras) {
        const regrasRota = normalizarAgendaRotaRegras(response.data.agenda_rota_regras);
        setRenderingPolicy(regrasRota.rendering_policy);
      }
      const auxiliaryLoads = [];
      if (includeRelated) {
        auxiliaryLoads.push(() => carregarRelacionadosVisiveis(items, loadSequence));
      }
      if (includeResumo) {
        auxiliaryLoads.push(() => carregarResumoFinanceiro());
      }
      if (auxiliaryLoads.length > 0) {
        void executarCargasAuxiliaresAgenda(auxiliaryLoads);
      }
      setErro("");
    } catch (error: any) {
      if (loadSequence !== agendaLoadSequenceRef.current) return;
      console.error("Erro ao carregar:", error);
      if (error.response?.status === 401) {
        setErro("Sessão expirada. Redirecionando...");
        localStorage.removeItem("token");
        setTimeout(() => router.push("/"), 2000);
      } else {
        setErro("Erro ao carregar agendamentos");
      }
    } finally {
      if (loadSequence === agendaLoadSequenceRef.current) {
        setLoading(false);
      }
    }
  };

  const agendarRefreshRealtime = useCallback(
    (payload?: { action?: string; agendamento_id?: number }) => {
      if (payload?.action) {
        const sufixoId =
          typeof payload.agendamento_id === "number" && Number.isFinite(payload.agendamento_id)
            ? ` #${payload.agendamento_id}`
            : "";
        setMensagemRealtime(`Atualizacao em tempo real: ${payload.action}${sufixoId}.`);
      }

      if (realtimeRefreshTimeoutRef.current) {
        return;
      }

      realtimeRefreshTimeoutRef.current = setTimeout(() => {
        realtimeRefreshTimeoutRef.current = null;
        void carregarAgendamentos({ includeRelated: false, includeResumo: false });
      }, 700);
    },
    [carregarAgendamentos]
  );

  const mostrarToastRealtime = useCallback((payload?: AgendaRealtimePayload) => {
    const toast = montarToastAgendaRealtime(payload);
    if (!toast) {
      return;
    }

    const agendamentoId =
      typeof payload?.agendamento_id === "number" && Number.isFinite(payload.agendamento_id)
        ? payload.agendamento_id
        : undefined;

    setToastRealtime({
      ...toast,
      agendamentoId,
    });
    if (toastRealtimeTimeoutRef.current) {
      clearTimeout(toastRealtimeTimeoutRef.current);
    }
    toastRealtimeTimeoutRef.current = setTimeout(() => {
      setToastRealtime(null);
      toastRealtimeTimeoutRef.current = null;
    }, 4000);
  }, []);

  const { conectado: realtimeConectado, ultimoEvento: realtimeUltimoEvento } = useAgendaRealtime(
    authChecked,
    (payload) => {
      agendarRefreshRealtime({
        action: payload.action,
        agendamento_id:
          typeof payload.agendamento_id === "number" ? payload.agendamento_id : undefined,
      });
      mostrarToastRealtime(payload);
    }
  );

  const abrirAgendamentoDoToast = useCallback(
    async (agendamentoId: number) => {
      try {
        let agendamento = agendamentos.find((item) => item.id === agendamentoId) || null;
        if (!agendamento) {
          const response = await api.get(`/agenda/${agendamentoId}`);
          agendamento = response.data as Agendamento;
        }

        setAgendamentoEditando(agendamento);
        setSlotSelecionado(null);
        setModalAberto(true);
        setToastRealtime(null);
      } catch (error) {
        console.error("Erro ao abrir agendamento pelo toast em tempo real:", error);
        setErro("Nao foi possivel abrir o agendamento do toast.");
      }
    },
    [agendamentos]
  );

  const carregarRelacionadosVisiveis = async (
    items: Agendamento[],
    agendaLoadSequence = agendaLoadSequenceRef.current
  ) => {
    const relatedLoadSequence = ++relatedLoadSequenceRef.current;
    const isCurrentLoad = () =>
      relatedLoadSequence === relatedLoadSequenceRef.current &&
      agendaLoadSequence === agendaLoadSequenceRef.current;
    const idsVisiveis = extrairIdsAgendamentosVisiveis(items);
    const limparRelacionados = () => {
      if (!isCurrentLoad()) return;
      setLaudosVinculados({});
      setOrdensServicoPorAgendamento({});
      setClinicasEndereco({});
      setTutoresEndereco({});
    };

    if (idsVisiveis.length === 0) {
      limparRelacionados();
      return;
    }

    const idsAgendamento = new Set(idsVisiveis);
    const pacientePorAgendamento = new Map(
      items.map((item) => [item.id, Number(item.paciente_id || 0)])
    );

    try {
      const response = await api.get("/agenda/relacionados", {
        params: { agendamento_ids: idsVisiveis.join(",") },
      });
      const listaLaudos = Array.isArray(response.data?.laudos) ? response.data.laudos : [];
      const listaOrdens = Array.isArray(response.data?.ordens_servico)
        ? response.data.ordens_servico
        : [];
      const listaClinicas = Array.isArray(response.data?.clinicas) ? response.data.clinicas : [];
      const listaTutores = Array.isArray(response.data?.tutores) ? response.data.tutores : [];

      if (!isCurrentLoad()) return;

      const mapaLaudos: LaudosVinculadosPorAgendamento = {};
      for (const laudo of listaLaudos) {
        const agendamentoId = Number(laudo?.agendamento_id);
        if (!Number.isInteger(agendamentoId) || !idsAgendamento.has(agendamentoId)) {
          continue;
        }

        const pacienteLaudoId = Number(laudo?.paciente_id);
        const pacienteAgendamentoId = Number(pacientePorAgendamento.get(agendamentoId) || 0);
        if (
          Number.isFinite(pacienteLaudoId) &&
          pacienteLaudoId > 0 &&
          Number.isFinite(pacienteAgendamentoId) &&
          pacienteAgendamentoId > 0 &&
          pacienteLaudoId !== pacienteAgendamentoId
        ) {
          continue;
        }

        const tipo = String(laudo?.tipo || "");
        const laudoId = Number(laudo?.id);
        if (!tipo || !Number.isInteger(laudoId)) {
          continue;
        }

        const laudosDoAgendamento = mapaLaudos[agendamentoId] || {};
        const anterior = laudosDoAgendamento[tipo];
        if (!anterior || laudoId > anterior.id) {
          mapaLaudos[agendamentoId] = {
            ...laudosDoAgendamento,
            [tipo]: {
              id: laudoId,
              status: String(laudo?.status || ""),
              titulo: String(laudo?.titulo || `Laudo ${laudoId}`),
              tipo,
            },
          };
        }
      }

      const mapaOrdens: Record<number, OrdemServicoResumo> = {};
      for (const os of listaOrdens) {
        const agendamentoId = Number(os?.agendamento_id);
        if (!Number.isInteger(agendamentoId) || !idsAgendamento.has(agendamentoId)) {
          continue;
        }

        const osId = Number(os?.id);
        if (!Number.isInteger(osId)) {
          continue;
        }

        const anterior = mapaOrdens[agendamentoId];
        if (!anterior || osId > anterior.id) {
          mapaOrdens[agendamentoId] = {
            id: osId,
            agendamento_id: agendamentoId,
            numero_os: String(os?.numero_os || ""),
            status: String(os?.status || ""),
            valor_servico: Number(os?.valor_servico || 0),
            desconto: Number(os?.desconto || 0),
            valor_final: Number(os?.valor_final || 0),
          };
        }
      }

      const mapaClinicas: Record<number, ClinicaEndereco> = {};
      for (const clinica of listaClinicas) {
        const clinicaId = Number(clinica?.id);
        if (!Number.isInteger(clinicaId) || clinicaId <= 0) continue;
        mapaClinicas[clinicaId] = {
          id: clinicaId,
          nome: clinica?.nome || null,
          endereco: clinica?.endereco || null,
          numero: clinica?.numero || null,
          bairro: clinica?.bairro || null,
          cidade: clinica?.cidade || null,
          estado: clinica?.estado || null,
          cep: clinica?.cep || null,
          latitude: normalizarCoordenadaOpcional(clinica?.latitude),
          longitude: normalizarCoordenadaOpcional(clinica?.longitude),
          endereco_normalizado: clinica?.endereco_normalizado || null,
        };
      }

      const mapaTutores: Record<number, TutorEndereco> = {};
      for (const tutor of listaTutores) {
        const tutorId = Number(tutor?.id);
        if (!Number.isInteger(tutorId) || tutorId <= 0) continue;
        mapaTutores[tutorId] = {
          id: tutorId,
          nome: tutor?.nome || null,
          endereco: tutor?.endereco || null,
          numero: tutor?.numero || null,
          bairro: tutor?.bairro || null,
          cidade: tutor?.cidade || null,
          estado: tutor?.estado || null,
          cep: tutor?.cep || null,
          latitude: normalizarCoordenadaOpcional(tutor?.latitude),
          longitude: normalizarCoordenadaOpcional(tutor?.longitude),
          endereco_normalizado: tutor?.endereco_normalizado || null,
        };
      }

      setLaudosVinculados(mapaLaudos);
      setOrdensServicoPorAgendamento(mapaOrdens);
      setClinicasEndereco(mapaClinicas);
      setTutoresEndereco(mapaTutores);
    } catch (error) {
      console.error("Erro ao carregar dados relacionados aos agendamentos visiveis:", error);
      limparRelacionados();
    }
  };

  const carregarResumoFinanceiro = async () => {
    const loadSequence = ++financialSummaryLoadSequenceRef.current;
    if (!isAdmin || modoVisualizacao !== "lista") {
      setResumoFinanceiro(null);
      setErroResumoFinanceiro(false);
      return;
    }

    const inicio = periodoConsulta.inicio || filtroData || hojeLocal();
    const fim = periodoConsulta.fim || inicio;
    setCarregandoResumoFinanceiro(true);
    setErroResumoFinanceiro(false);

    try {
      const params = new URLSearchParams();
      params.append("data_inicio", inicio);
      params.append("data_fim", fim);
      if (filtroClinicaId !== "todos") {
        params.append("clinica_id", filtroClinicaId);
      }
      if (filtroOrigemAtendimento !== "todos") {
        params.append("origem_atendimento", filtroOrigemAtendimento);
      }
      if (filtroServicoId !== "todos") {
        params.append("servico_id", filtroServicoId);
      }
      const pacienteNome = filtroPacienteNome.trim();
      if (pacienteNome) {
        params.append("paciente_nome", pacienteNome);
      }
      const tutorNome = filtroTutorNome.trim();
      if (tutorNome) {
        params.append("tutor_nome", tutorNome);
      }

      const respResumo = await api.get(`/agenda/resumo-financeiro?${params.toString()}`);
      if (loadSequence !== financialSummaryLoadSequenceRef.current) return;
      setResumoFinanceiro(respResumo.data || null);
      setErroResumoFinanceiro(false);
    } catch (error: any) {
      if (loadSequence !== financialSummaryLoadSequenceRef.current) return;
      if (error?.response?.status !== 403) {
        console.error("Erro ao carregar resumo financeiro da agenda:", error);
      }
      setResumoFinanceiro(null);
      setErroResumoFinanceiro(true);
    } finally {
      if (loadSequence === financialSummaryLoadSequenceRef.current) {
        setCarregandoResumoFinanceiro(false);
      }
    }
  };

  const abrirWazeParaDestino = (destinoLocal: WazeDestinoLocal | null | undefined, nomeDestino?: string | null) => {
    const destino = montarWazeDestinoLocal(destinoLocal);
    if (!destino) {
      alert(`Nao ha endereco ou coordenadas cadastradas para ${nomeDestino || "este destino"}.`);
      return;
    }

    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || "");

    if (isMobile) {
      const startedAt = Date.now();
      window.location.href = destino.appUrl;

      window.setTimeout(() => {
        const elapsed = Date.now() - startedAt;
        const appProvavelmenteAberto = document.visibilityState === "hidden";
        if (!appProvavelmenteAberto && elapsed < 2200) {
          window.location.href = destino.webUrl;
        }
      }, 1200);
      return;
    }

    window.open(destino.webUrl, "_blank", "noopener,noreferrer");
  };

  const abrirGoogleMapsParaDestino = (
    destinoLocal: WazeDestinoLocal | null | undefined,
    nomeDestino?: string | null
  ) => {
    const destino = montarGoogleMapsDestinoLocal(destinoLocal);
    if (!destino) {
      alert(`Nao ha endereco ou coordenadas cadastradas para ${nomeDestino || "este destino"}.`);
      return;
    }

    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || "");
    if (isMobile) {
      window.location.href = destino;
      return;
    }

    window.open(destino, "_blank", "noopener,noreferrer");
  };

  const resumoPagamentoModal = useMemo(() => {
    const linhas = pagamentosRecebimento.map((item) => {
      const codigo = normalizarCodigoFormaPagamento(item.forma_codigo);
      const forma = formasPagamentoDisponiveis.find(
        (opcao) => normalizarCodigoFormaPagamento(opcao.codigo) === codigo
      );
      const valor = parseMoneyValue(item.valor);
      const taxaPercentual = Number(forma?.taxa_percentual || 0);
      const taxaFixa = Number(forma?.taxa_fixa || 0);
      const taxa = Number((valor * (taxaPercentual / 100) + taxaFixa).toFixed(2));
      const liquido = Number((valor - taxa).toFixed(2));
      return {
        ...item,
        forma,
        valor,
        taxaPercentual,
        taxaFixa,
        taxa,
        liquido,
      };
    });
    const totalBruto = linhas.reduce((acc, item) => acc + item.valor, 0);
    const totalTaxa = linhas.reduce((acc, item) => acc + item.taxa, 0);
    const totalLiquido = linhas.reduce((acc, item) => acc + item.liquido, 0);
    const valorOsBrutoDireto = Number(osPagamentoAtual?.valor_servico || 0);
    const descontoBase = Number(osPagamentoAtual?.desconto || 0);
    const valorOsBruto = Number(
      (valorOsBrutoDireto > 0 ? valorOsBrutoDireto : Number(osPagamentoAtual?.valor_final || 0) + descontoBase).toFixed(
        2
      )
    );
    const descontoSolicitado = parseMoneyValue(descontoPagamento);
    const descontoAplicado = Math.max(0, Math.min(descontoSolicitado, Math.max(0, valorOsBruto)));
    const valorOs = Number((Math.max(0, valorOsBruto - descontoAplicado)).toFixed(2));
    const limiteCredito = Math.max(0, Number(saldoCreditoClientePagamento || 0));
    const creditoSolicitado = parseMoneyValue(valorCreditoUtilizadoPagamento);
    const creditoUtilizado = usarCreditoClientePagamento
      ? Math.max(0, Math.min(creditoSolicitado, limiteCredito))
      : 0;
    const totalCoberto = Number((totalBruto + creditoUtilizado).toFixed(2));
    const diferenca = Number((totalCoberto - valorOs).toFixed(2));
    return {
      linhas,
      totalBruto,
      totalTaxa,
      totalLiquido,
      totalCoberto,
      valorOsBruto,
      descontoAplicado,
      valorOs,
      limiteCredito,
      creditoSolicitado,
      creditoUtilizado,
      diferenca,
      excedente: diferenca > 0 ? diferenca : 0,
      faltante: diferenca < 0 ? Math.abs(diferenca) : 0,
    };
  }, [
    descontoPagamento,
    formasPagamentoDisponiveis,
    osPagamentoAtual?.desconto,
    osPagamentoAtual?.valor_servico,
    osPagamentoAtual?.valor_final,
    pagamentosRecebimento,
    saldoCreditoClientePagamento,
    usarCreditoClientePagamento,
    valorCreditoUtilizadoPagamento,
  ]);

  const atualizarLinhaPagamento = useCallback((id: string, campo: "forma_codigo" | "valor", valor: string) => {
    setPagamentosRecebimento((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [campo]: valor } : item))
    );
  }, []);

  const removerLinhaPagamento = useCallback((id: string) => {
    setPagamentosRecebimento((prev) => {
      if (prev.length <= 1) return prev;
      return prev.filter((item) => item.id !== id);
    });
  }, []);

  const adicionarLinhaPagamento = useCallback(() => {
    const formaPadrao =
      formasPagamentoDisponiveis.find(
        (forma) => normalizarCodigoFormaPagamento(forma.codigo) === FORMA_PAGAMENTO_PADRAO
      ) || formasPagamentoDisponiveis[0];
    const codigo = normalizarCodigoFormaPagamento(formaPadrao?.codigo || FORMA_PAGAMENTO_PADRAO);
    setPagamentosRecebimento((prev) => [
      ...prev,
      {
        id: gerarPagamentoId(),
        forma_codigo: codigo,
        valor: "0.00",
      },
    ]);
  }, [formasPagamentoDisponiveis]);

  const abrirRecebimentoPagamentoModal = (agendamentoId: number) => {
    const osVinculada = ordensServicoPorAgendamento[agendamentoId];
    if (!osVinculada) {
      setErro("Este agendamento nao possui ordem de servico vinculada para recebimento.");
      return;
    }

    if (osEstaPaga(osVinculada.status)) {
      setErro("");
      return;
    }

    setErro("");
    const formaPadrao =
      formasPagamentoDisponiveis.find(
        (forma) => normalizarCodigoFormaPagamento(forma.codigo) === FORMA_PAGAMENTO_PADRAO
      ) || formasPagamentoDisponiveis[0];
    const formaCodigo = normalizarCodigoFormaPagamento(formaPadrao?.codigo || FORMA_PAGAMENTO_PADRAO);
    setPagamentosRecebimento([
      {
        id: gerarPagamentoId(),
        forma_codigo: formaCodigo,
        valor: toMoneyInput(Number(osVinculada.valor_final || 0)),
      },
    ]);
    setDescontoPagamento(toMoneyInput(Number(osVinculada.desconto || 0)));
    setDataRecebimentoPagamento(hojeLocal());
    setDestinoCreditoExcedente("cliente");
    setSaldoCreditoClientePagamento(0);
    setCarregandoSaldoCreditoPagamento(false);
    setErroSaldoCreditoPagamento("");
    setUsarCreditoClientePagamento(false);
    setValorCreditoUtilizadoPagamento("0.00");
    setEnviarReciboPdfWhatsAppAposRecebimento(false);
    setAgendamentoPagamentoId(agendamentoId);
    setModalPagamentoAberto(true);
    if (!formasPagamentoDisponiveis.length) {
      void carregarFormasPagamento();
    }
  };

  const confirmarRecebimentoPagamento = async () => {
    if (!agendamentoPagamentoId) return;
    const osVinculada = ordensServicoPorAgendamento[agendamentoPagamentoId];
    if (!osVinculada) {
      setErro("Este agendamento nao possui ordem de servico vinculada para recebimento.");
      setModalPagamentoAberto(false);
      setAgendamentoPagamentoId(null);
      return;
    }

    try {
      setRecebendoPagamentoId(agendamentoPagamentoId);
      setErro("");
      const pagamentosPayload = resumoPagamentoModal.linhas
        .filter((item) => item.valor > 0)
        .map((item) => ({
          forma_pagamento: normalizarCodigoFormaPagamento(item.forma_codigo),
          forma_pagamento_config_id: item.forma?.id ?? undefined,
          valor: Number(item.valor.toFixed(2)),
        }));
      const creditoUtilizado = Number(resumoPagamentoModal.creditoUtilizado || 0);

      if (pagamentosPayload.length === 0 && creditoUtilizado <= 0 && resumoPagamentoModal.valorOs > 0) {
        setErro("Informe ao menos um pagamento com valor maior que zero ou utilize credito disponivel.");
        return;
      }

      await api.patch(`/ordens-servico/${osVinculada.id}/receber`, {
        pagamentos: pagamentosPayload,
        data_recebimento: dataRecebimentoPagamento || null,
        desconto: Number(resumoPagamentoModal.descontoAplicado.toFixed(2)),
        valor_credito_utilizado: Number(creditoUtilizado.toFixed(2)),
        destino_credito_excedente: destinoCreditoExcedente,
      });

      let avisoRecibo = "";
      if (enviarReciboPdfWhatsAppAposRecebimento) {
        try {
          await api.post(`/ordens-servico/${osVinculada.id}/whatsapp/recibo-pdf`, {
            idempotency_key: criarIdempotencyKeyWhatsApp("agenda-recibo-pdf", osVinculada.id),
          });
        } catch (error: any) {
          avisoRecibo =
            error?.response?.data?.detail ||
            "O recebimento foi registrado, mas nao foi possivel enviar o recibo PDF para a clinica pelo WhatsApp.";
        }
      }

      setModalPagamentoAberto(false);
      setAgendamentoPagamentoId(null);
      setPagamentosRecebimento([]);
      setSaldoCreditoClientePagamento(0);
      setCarregandoSaldoCreditoPagamento(false);
      setErroSaldoCreditoPagamento("");
      setUsarCreditoClientePagamento(false);
      setValorCreditoUtilizadoPagamento("0.00");
      setDescontoPagamento("0.00");
      setEnviarReciboPdfWhatsAppAposRecebimento(false);
      await carregarAgendamentos();
      if (avisoRecibo) {
        window.alert(`Recebimento registrado com sucesso.\n\nAviso do WhatsApp: ${avisoRecibo}`);
      } else if (enviarReciboPdfWhatsAppAposRecebimento) {
        window.alert("Recebimento registrado e recibo PDF enviado para a clinica pelo WhatsApp!");
      }
    } catch (error: any) {
      console.error("Erro ao receber pagamento da OS na agenda:", error);
      const detail = error?.response?.data?.detail;
      const detailTexto = Array.isArray(detail)
        ? detail.map((item: any) => item?.msg || item?.message || JSON.stringify(item)).join("; ")
        : typeof detail === "string"
          ? detail
          : detail?.message || "";
      setErro(detailTexto || "Nao foi possivel registrar o recebimento desta OS.");
    } finally {
      setRecebendoPagamentoId(null);
    }
  };

  const atualizarStatus = async (id: number, novoStatus: StatusType, tipoHorarioParam?: "comercial" | "plantao") => {
    setErro("");
    // Se for Realizado, abre o modal de seleção de tipo de horário
    if (novoStatus === "Realizado" && !tipoHorarioParam) {
      setModalTipoHorario({ id, status: novoStatus });
      return;
    }

    const agendamentoAtual = agendamentos.find((item) => item.id === id);
    if (
      agendamentoAtual?.status === "Expirado" &&
      novoStatus === "Agendado" &&
      (!agendamentoAtual.paciente_id || !agendamentoAtual.tutor_id)
    ) {
      setErro(
        "Antes de confirmar tardiamente, abra a reserva e preencha os dados do tutor e do pet. Depois use 'Agendar após confirmação tardia'."
      );
      return;
    }

    setAtualizandoStatus(id);
    try {
      const enviarAtualizacaoStatus = (
        confirmarReservaExpirada = false,
        confirmarConflitoDeslocamento = false
      ) => {
        const params = new URLSearchParams();
        params.append("status", novoStatus);
        if (tipoHorarioParam) {
          params.append("tipo_horario", tipoHorarioParam);
        }
        if (confirmarReservaExpirada) {
          params.append("confirmar_slot_reserva_expirada", "true");
        }
        if (confirmarConflitoDeslocamento) {
          params.append("confirmar_conflito_deslocamento", "true");
        }
        return api.patch(`/agenda/${id}/status?${params.toString()}`);
      };

      let response;
      let confirmouReservaExpirada = false;
      let confirmouConflitoDeslocamento = false;
      // Uma reativação tardia pode bater em duas confirmações em sequência
      // (reserva expirada e conflito de rota), por isso o retry em laço.
      for (let tentativa = 0; tentativa < 3 && !response; tentativa += 1) {
        try {
          response = await enviarAtualizacaoStatus(
            confirmouReservaExpirada,
            confirmouConflitoDeslocamento
          );
        } catch (errorTentativa: any) {
          const detail = errorTentativa?.response?.data?.detail;
          const codigo =
            errorTentativa?.response?.status === 409 ? detail?.codigo : undefined;
          if (
            !confirmouReservaExpirada &&
            [
              "CONFIRMACAO_SLOT_RESERVA_EXPIRADA",
              "CONFIRMACAO_REATIVACAO_RESERVA_EXPIRADA",
            ].includes(codigo)
          ) {
            const confirmou = await fortinho.confirm({
              title:
                codigo === "CONFIRMACAO_REATIVACAO_RESERVA_EXPIRADA"
                  ? "Confirmação recebida após o prazo"
                  : "ATENÇÃO: este horário teve uma reserva expirada",
              message:
                codigo === "CONFIRMACAO_REATIVACAO_RESERVA_EXPIRADA"
                  ? "Confirme somente se este mesmo cliente respondeu depois do vencimento. O sistema verificará se o horário ainda está livre antes de mudar o status para Agendado."
                  : "Antes de reativar este horário, volte às mensagens do WhatsApp e confira se a clínica enviou os dados do tutor ou do pet após o prazo. Só continue se não houver resposta.",
              mood: "alert",
              gesture: "open-arms",
              confirmLabel:
                codigo === "CONFIRMACAO_REATIVACAO_RESERVA_EXPIRADA"
                  ? "Cliente confirmou; agendar"
                  : "Revisei as mensagens e quero continuar",
              cancelLabel:
                codigo === "CONFIRMACAO_REATIVACAO_RESERVA_EXPIRADA"
                  ? "Cancelar"
                  : "Voltar e verificar WhatsApp",
            });
            if (!confirmou) return;
            confirmouReservaExpirada = true;
            continue;
          }
          if (codigo === "CONFLITO_DESLOCAMENTO" && !confirmouConflitoDeslocamento) {
            // Só admin pode abrir exceção de rota; para os demais o erro segue
            // o fluxo normal de exibição.
            if (!isAdmin) throw errorTentativa;
            const confirmou = await fortinho.confirm({
              title: "Conflito de deslocamento na rota",
              message: `${
                typeof detail?.mensagem === "string" ? detail.mensagem : ""
              } Como administrador, você pode abrir uma exceção para este agendamento. Ela fica registrada e vale enquanto horário, clínica e serviço não mudarem.`,
              mood: "alert",
              gesture: "open-arms",
              confirmLabel: "Abrir exceção e continuar",
              cancelLabel: "Voltar e ajustar o horário",
            });
            if (!confirmou) return;
            confirmouConflitoDeslocamento = true;
            continue;
          }
          throw errorTentativa;
        }
      }
      if (!response) return;
      await carregarAgendamentos();
      
      // Se gerou OS, mostra o modal
      if (response.data?.os_gerada) {
        setOsGerada(response.data.os_gerada);
      }
    } catch (error: any) {
      console.error("Erro ao atualizar status:", error);
      const detail = error?.response?.data?.detail;
      const detailTexto =
        typeof detail === "string"
          ? detail
          : (typeof detail?.mensagem === "string" ? detail.mensagem : error.message);
      const mensagemErro = String(detailTexto || "Falha inesperada.");
      const exigeFinalizacaoClinica =
        novoStatus === "Realizado" &&
        error?.response?.status === 409 &&
        mensagemErro.includes("Finalize pelo modulo Atendimento");
      if (exigeFinalizacaoClinica) {
        router.push(`/atendimento?agendamento_id=${id}`);
        return;
      }
      setErro("Erro ao atualizar status: " + mensagemErro);
    } finally {
      setAtualizandoStatus(null);
    }
  };

  const obterLaudoVinculado = (agendamentoId: number, tipo: string) =>
    laudosVinculados[agendamentoId]?.[tipo];

  const obterUltimoLaudoVinculado = (agendamentoId: number) => {
    const laudosDoAgendamento = Object.values(laudosVinculados[agendamentoId] || {});
    return laudosDoAgendamento.reduce<LaudoVinculado | undefined>(
      (maisRecente, atual) => (!maisRecente || atual.id > maisRecente.id ? atual : maisRecente),
      undefined
    );
  };

  const confirmarRealizado = async () => {
    if (!modalTipoHorario) return;
    await atualizarStatus(modalTipoHorario.id, modalTipoHorario.status, tipoHorario);
    setModalTipoHorario(null);
  };

  const abrirModalReabilitarReserva = (agendamento: Agendamento) => {
    setErro("");
    setPrazoReabilitacaoHoras(String(PRAZO_REABILITACAO_HORAS_PADRAO));
    setModalReabilitarReserva(agendamento);
  };

  const confirmarReabilitacaoReserva = async () => {
    const alvo = modalReabilitarReserva;
    if (!alvo) return;

    setErro("");
    const horas = normalizarPrazoReabilitacaoHoras(prazoReabilitacaoHoras);
    if (horas === null) {
      setErro(
        `Informe um prazo entre ${PRAZO_REABILITACAO_HORAS_MIN} e ${PRAZO_REABILITACAO_HORAS_MAX} horas.`
      );
      return;
    }

    setReabilitandoReservaId(alvo.id);
    try {
      const enviarReabilitacao = (
        confirmarSlotReservaExpirada = false,
        confirmarConflitoDeslocamento = false
      ) =>
        api.post(`/agenda/${alvo.id}/reabilitar-reserva`, {
          prazo_confirmacao_horas: horas,
          confirmar_slot_reserva_expirada: confirmarSlotReservaExpirada,
          confirmar_conflito_deslocamento: confirmarConflitoDeslocamento,
        });

      let response;
      let confirmouSlotReservaExpirada = false;
      let confirmouConflitoDeslocamento = false;
      for (let tentativa = 0; tentativa < 3 && !response; tentativa += 1) {
        try {
          response = await enviarReabilitacao(
            confirmouSlotReservaExpirada,
            confirmouConflitoDeslocamento
          );
        } catch (errorTentativa: any) {
          const detail = errorTentativa?.response?.data?.detail;
          const codigo =
            errorTentativa?.response?.status === 409 ? detail?.codigo : undefined;
          if (
            codigo === "CONFIRMACAO_SLOT_RESERVA_EXPIRADA" &&
            !confirmouSlotReservaExpirada
          ) {
            const confirmou = await fortinho.confirm({
              title: "ATENÇÃO: outra reserva expirada neste horário",
              message:
                "Outra clínica também teve uma reserva expirada neste slot. Confira as mensagens do WhatsApp antes de devolver o horário para esta clínica.",
              mood: "alert",
              gesture: "open-arms",
              confirmLabel: "Revisei as mensagens e quero continuar",
              cancelLabel: "Voltar e verificar WhatsApp",
            });
            if (!confirmou) return;
            confirmouSlotReservaExpirada = true;
            continue;
          }
          if (codigo === "CONFLITO_DESLOCAMENTO" && !confirmouConflitoDeslocamento) {
            if (!isAdmin) throw errorTentativa;
            const confirmou = await fortinho.confirm({
              title: "Conflito de deslocamento na rota",
              message: `${
                typeof detail?.mensagem === "string" ? detail.mensagem : ""
              } Como administrador, você pode abrir uma exceção para este agendamento. Ela fica registrada e vale enquanto horário, clínica e serviço não mudarem.`,
              mood: "alert",
              gesture: "open-arms",
              confirmLabel: "Abrir exceção e reabilitar",
              cancelLabel: "Voltar e ajustar o horário",
            });
            if (!confirmou) return;
            confirmouConflitoDeslocamento = true;
            continue;
          }
          throw errorTentativa;
        }
      }
      if (!response) return;

      setModalReabilitarReserva(null);
      setErro("");
      await carregarAgendamentos();
      fortinho.notify({
        title: "Reserva reabilitada",
        message:
          response.data?.mensagem ||
          "O horário voltou a ficar reservado até o novo prazo de confirmação.",
        mood: "happy",
        gesture: "wave",
      });
    } catch (error: any) {
      console.error("Erro ao reabilitar reserva expirada:", error);
      const detail = error?.response?.data?.detail;
      const detailTexto =
        typeof detail === "string"
          ? detail
          : typeof detail?.mensagem === "string"
            ? detail.mensagem
            : error?.message;
      setErro("Erro ao reabilitar reserva: " + String(detailTexto || "Falha inesperada."));
    } finally {
      setReabilitandoReservaId(null);
    }
  };

  const cancelarAgendamento = async (id: number) => {
    try {
      await api.patch(`/agenda/${id}/status?status=Cancelado`);
      setConfirmando(null);
      await carregarAgendamentos();
    } catch (error: any) {
      console.error("Erro ao cancelar:", error);
      setErro("Erro ao cancelar agendamento");
    }
  };

  const excluirAgendamento = async (id: number) => {
    try {
      await api.delete(`/agenda/${id}`);
      setConfirmando(null);
      await carregarAgendamentos();
    } catch (error: any) {
      console.error("Erro ao excluir:", error);
      if (error.response?.status === 403) {
        setErro("Apenas administradores e a equipe de recepção podem excluir agendamentos");
      } else {
        setErro("Erro ao excluir agendamento");
      }
    }
  };

  const getRotaNovoLaudo = (tipo: string, agendamentoId: number) => {
    if (tipo === TIPO_LAUDO_ELETROCARDIOGRAMA) {
      return `/laudos/eletrocardiograma/upload?agendamento_id=${agendamentoId}`;
    }
    if (tipo === TIPO_LAUDO_PRESSAO_ARTERIAL) {
      return `/laudos/novo?agendamento_id=${agendamentoId}&tipo=${TIPO_LAUDO_PRESSAO_ARTERIAL}`;
    }
    const basePath =
      tipo === TIPO_LAUDO_ULTRASSOM_ABDOMINAL ? "/ultrassonografia-abdominal/novo" : "/laudos/novo";
    return `${basePath}?agendamento_id=${agendamentoId}`;
  };

  const abrirFluxoLaudo = (ag: Agendamento, tipo: string) => {
    const laudoVinculado = obterLaudoVinculado(ag.id, tipo);
    if (laudoVinculado?.id) {
      router.push(getLaudoEditPath(laudoVinculado.id, tipo));
      return;
    }
    router.push(getRotaNovoLaudo(tipo, ag.id));
  };

  const abrirFluxoAtendimento = (ag: Agendamento) => {
    router.push(`/atendimento?agendamento_id=${ag.id}`);
  };

  const podeBaixarLaudo = (status?: string) => {
    const statusNormalizado = (status || "").trim().toLowerCase();
    return statusNormalizado === "finalizado" || statusNormalizado === "arquivado";
  };

  const baixarLaudoPdf = async (ag: Agendamento) => {
    const laudoVinculado = obterUltimoLaudoVinculado(ag.id);
    if (!laudoVinculado?.id) return;

    try {
      if (laudoVinculado.tipo === TIPO_LAUDO_ELETROCARDIOGRAMA) {
        await baixarLaudoPdfOriginal(laudoVinculado.id, `eletrocardiograma_agendamento_${ag.id}.pdf`);
        return;
      }
      await baixarLaudoPdfUtil(laudoVinculado.id, `laudo_agendamento_${ag.id}.pdf`);
    } catch (error) {
      console.error("Erro ao baixar PDF do laudo:", error);
      alert("Nao foi possivel baixar o laudo agora.");
    }
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      'Agendado': 'bg-blue-100 text-blue-800 border-blue-200',
      'Reservado': 'bg-amber-100 text-amber-800 border-amber-200',
      'Confirmado': 'bg-green-100 text-green-800 border-green-200',
      'Em atendimento': 'bg-yellow-100 text-yellow-800 border-yellow-200',
      'Realizado': 'bg-emerald-100 text-emerald-800 border-emerald-200',
      'Cancelado': 'bg-red-100 text-red-800 border-red-200',
      'Faltou': 'bg-orange-100 text-orange-800 border-orange-200',
      'Expirado': 'bg-slate-100 text-slate-700 border-slate-300',
    };
    return colors[status] || 'bg-gray-100 text-gray-800 border-gray-200';
  };

  const getStatusIcon = (status: string) => {
    const icons: Record<string, any> = {
      'Agendado': Calendar,
      'Reservado': Clock,
      'Confirmado': CheckCircle2,
      'Em atendimento': PlayCircle,
      'Realizado': CheckCircle,
      'Cancelado': XCircle,
      'Faltou': AlertCircle,
      'Expirado': AlertCircle,
    };
    return icons[status] || Calendar;
  };

  const getOrdenacaoTimestamp = (ag: Agendamento) => {
    const inicioLocal = parseAgendamentoInicioLocal(ag);
    if (inicioLocal) return inicioLocal.getTime();
    return Number.MAX_SAFE_INTEGER;
  };

  const agendamentosFiltrados = [...agendamentos]
    .filter((a) => {
      const matchStatus = filtroStatus === "todos" || a.status === filtroStatus;
      const origemAtual = String(a.origem_atendimento || "clinica_parceira").trim() || "clinica_parceira";
      const matchOrigem =
        filtroOrigemAtendimento === "todos" || origemAtual === filtroOrigemAtendimento;
      const termo = busca.toLowerCase();
      const matchBusca = !busca ||
        (a.paciente?.toLowerCase().includes(termo)) ||
        (a.tutor?.toLowerCase().includes(termo)) ||
        (a.clinica?.toLowerCase().includes(termo)) ||
        (a.servico?.toLowerCase().includes(termo));
      return matchStatus && matchOrigem && matchBusca;
    })
    .sort((a, b) => {
      const diff = getOrdenacaoTimestamp(a) - getOrdenacaoTimestamp(b);
      if (diff !== 0) return diff;
      return a.id - b.id;
    });

  const diasPanoramica = useMemo(() => {
    const dataBase = filtroData || hojeLocal();

    if (modoVisualizacao === "panoramica-semana") {
      const inicioSemana = inicioDaSemana(dataBase);
      return Array.from({ length: 7 }, (_, idx) => {
        const data = new Date(inicioSemana);
        data.setDate(inicioSemana.getDate() + idx);
        return toDateInput(data);
      });
    }

    return [dataBase];
  }, [filtroData, modoVisualizacao]);

  const jornadaPanoramicaPorDia = useMemo(() => {
    const mapa = new Map<string, ReturnType<typeof obterJornadaDia>>();
    for (const dia of diasPanoramica) {
      mapa.set(dia, obterJornadaDia(dia, agendaSemanal, agendaFeriados, agendaExcecoes));
    }
    return mapa;
  }, [diasPanoramica, agendaSemanal, agendaFeriados, agendaExcecoes]);

  const intervaloSlotMinutos = useMemo(() => {
    const parsed = Number(renderingPolicy.slot_interval_min);
    if (!Number.isFinite(parsed)) return SLOT_INTERVALO_PADRAO_MIN;
    return Math.max(5, Math.min(120, Math.round(parsed)));
  }, [renderingPolicy.slot_interval_min]);

  const slotsPanoramica = useMemo(() => {
    const inicioConfigMin = horarioParaMinutos(renderingPolicy.window_start);
    const fimConfigMin = horarioParaMinutos(renderingPolicy.window_end);
    const janelaCustomValida =
      Boolean(renderingPolicy.use_custom_window) &&
      inicioConfigMin !== null &&
      fimConfigMin !== null &&
      fimConfigMin > inicioConfigMin;

    if (janelaCustomValida) {
      return gerarSlots(inicioConfigMin, fimConfigMin, intervaloSlotMinutos);
    }

    let inicioMin = Number.POSITIVE_INFINITY;
    let fimMin = 0;

    for (const dia of diasPanoramica) {
      const jornada = jornadaPanoramicaPorDia.get(dia);
      if (!jornada || jornada.fechado) continue;
      const minDiaInicio = horarioParaMinutos(jornada.inicio);
      const minDiaFim = horarioParaMinutos(jornada.fim);
      if (minDiaInicio === null || minDiaFim === null) continue;
      inicioMin = Math.min(inicioMin, minDiaInicio);
      fimMin = Math.max(fimMin, minDiaFim);
    }

    if (!Number.isFinite(inicioMin) || fimMin <= inicioMin) {
      const fallbackInicio = horarioParaMinutos(DEFAULT_AGENDA_SEMANAL["1"].inicio) ?? 8 * 60;
      const fallbackFim = horarioParaMinutos(DEFAULT_AGENDA_SEMANAL["1"].fim) ?? 14 * 60;
      return gerarSlots(fallbackInicio, fallbackFim, intervaloSlotMinutos);
    }

    return gerarSlots(inicioMin, fimMin, intervaloSlotMinutos);
  }, [diasPanoramica, intervaloSlotMinutos, jornadaPanoramicaPorDia, renderingPolicy]);

  const mapaOcupacao = useMemo(() => {
    const mapa = new Map<string, Agendamento[]>();

    for (const ag of agendamentosFiltrados) {
      // Cancelado ou expirado não deve ocupar slot na panorâmica.
      if (["cancelado", "expirado"].includes((ag.status || "").trim().toLowerCase())) continue;

      const inicio = parseAgendamentoInicioLocal(ag);
      if (!inicio) continue;

      const fim = parseAgendamentoFimLocal(ag, inicio);

      const cursor = new Date(inicio);
      cursor.setSeconds(0, 0);
      cursor.setMinutes(Math.floor(cursor.getMinutes() / intervaloSlotMinutos) * intervaloSlotMinutos);

      while (cursor < fim) {
        const chave = `${toDateInput(cursor)}|${toTimeInput(cursor)}`;
        const existentes = mapa.get(chave) || [];
        existentes.push(ag);
        mapa.set(chave, existentes);
        cursor.setMinutes(cursor.getMinutes() + intervaloSlotMinutos);
      }
    }

    return mapa;
  }, [agendamentosFiltrados, intervaloSlotMinutos]);

  const formatarDiaPanoramica = (data: string) => {
    const dt = parseDateInput(data);
    return dt.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" });
  };

  const abrirNovoNoHorario = (data: string, hora: string) => {
    const jornada = jornadaPanoramicaPorDia.get(data);
    if ((!jornada || !slotDentroDaJornada(hora, jornada)) && !isAdmin) {
      setErro(jornada?.motivo || "Agenda fechada para este horario.");
      return;
    }
    setErro("");
    setAgendamentoEditando(null);
    setSlotSelecionado({ data, hora });
    setModalAberto(true);
  };

  const stats = {
    total: agendamentos.length,
    agendado: agendamentos.filter(a => a.status === 'Agendado').length,
    reservado: agendamentos.filter(a => a.status === 'Reservado').length,
    confirmado: agendamentos.filter(a => a.status === 'Confirmado').length,
    emAtendimento: agendamentos.filter(a => a.status === 'Em atendimento').length,
    realizado: agendamentos.filter(a => a.status === 'Realizado').length,
    cancelado: agendamentos.filter(a => a.status === 'Cancelado').length,
  };

  const reservasEmAlerta = agendamentos
    .map((agendamento) => ({
      agendamento,
      prazo: obterEstadoPrazoReserva(agendamento, agoraReservas),
    }))
    .filter(
      (item): item is { agendamento: Agendamento; prazo: ReservaPrazoEstado } =>
        Boolean(item.prazo?.emAlerta)
    )
    .sort((a, b) => a.prazo.minutosRestantes - b.prazo.minutosRestantes);
  const existeReservaCritica = reservasEmAlerta.some((item) => item.prazo.critico);

  const formatarDataHora = (dataIso: string) => {
    if (!dataIso) return "-";
    const normalizado = dataIso.includes("T") ? dataIso : dataIso.replace(" ", "T");
    const data = new Date(normalizado);
    if (Number.isNaN(data.getTime())) {
      return dataIso;
    }
    return data.toLocaleString('pt-BR', { 
      day: '2-digit', 
      month: '2-digit', 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const formatarMoedaBRL = (valor: number) => {
    return Number(valor || 0).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
      minimumFractionDigits: 2,
    });
  };

  const navegarData = (dias: number) => {
    const data = parseDateInput(filtroData);
    data.setDate(data.getDate() + dias);
    setFiltroData(toDateInput(data));
  };

  const limparFiltrosAgenda = () => {
    const hoje = hojeLocal();
    setFiltroStatus("todos");
    setBusca("");
    setFiltroPacienteNome("");
    setFiltroTutorNome("");
    setFiltroOrigemAtendimento("todos");
    setFiltroClinicaId("todos");
    setFiltroServicoId("todos");
    setFiltroPeriodoInicio(hoje);
    setFiltroPeriodoFim(hoje);
    setFiltroData(hoje);
  };

  const formatarDataHoraAgendamento = (ag: Agendamento) => {
    if (ag.data && ag.hora) {
      const [ano, mes, dia] = String(ag.data).split("-");
      const hora = String(ag.hora).slice(0, 5);
      if (ano && mes && dia && hora) {
        return `${dia}/${mes}, ${hora}`;
      }
    }
    return formatarDataHora(ag.inicio);
  };

  const handleAgendamentoSuccess = async (agendamentoCriado?: { data?: string | null }) => {
    setSlotSelecionado(null);
    const dataCriada = agendamentoCriado?.data || "";
    if (dataCriada && modoVisualizacao === "lista") {
      setFiltroPeriodoInicio(dataCriada);
      setFiltroPeriodoFim(dataCriada);
      return;
    }
    if (dataCriada && dataCriada !== filtroData) {
      setFiltroData(dataCriada);
      return;
    }
    await carregarAgendamentos();
  };

  const dataResumoFinanceiro = filtroData || hojeLocal();
  const resumoPeriodoInicio = periodoConsulta.inicio || dataResumoFinanceiro;
  const resumoPeriodoFim = periodoConsulta.fim || resumoPeriodoInicio;
  const resumoInicioLabel = parseDateInput(resumoPeriodoInicio).toLocaleDateString("pt-BR");
  const resumoFimLabel = parseDateInput(resumoPeriodoFim).toLocaleDateString("pt-BR");
  const resumoPeriodoEhDia = resumoPeriodoInicio === resumoPeriodoFim;
  const dataResumoFinanceiroLabel = resumoPeriodoEhDia
    ? resumoInicioLabel
    : `${resumoInicioLabel} a ${resumoFimLabel}`;

  return (
    <DashboardLayout>
      <div className="fc-agenda-page">
        {(toastRealtime || erro) && (
          <div className="pointer-events-none fixed inset-x-4 top-[calc(env(safe-area-inset-top)+4.5rem)] z-[80] flex flex-col gap-2 sm:left-auto sm:w-[28rem] lg:top-16">
            {erro && (
              <div role="alert" className="pointer-events-auto flex max-h-[35dvh] items-start gap-3 overflow-y-auto rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 shadow-xl">
                <span className="min-w-0 flex-1 break-words">{erro}</span>
                <button
                  type="button"
                  onClick={() => setErro("")}
                  aria-label="Fechar aviso de erro"
                  className="shrink-0 rounded p-1 text-red-700 hover:bg-red-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}
            {toastRealtime && (
              <div className={`pointer-events-auto flex items-center gap-3 rounded-lg border px-3 py-2 text-xs shadow-lg ${toastRealtime.classe}`}>
                <span className="min-w-0 flex-1 font-medium">{toastRealtime.texto}</span>
                {typeof toastRealtime.agendamentoId === "number" && (
                  <button
                    type="button"
                    onClick={() => abrirAgendamentoDoToast(toastRealtime.agendamentoId as number)}
                    className="rounded-md border border-current/30 px-2 py-1 text-[11px] font-semibold hover:bg-white/40 transition-colors"
                  >
                    Abrir
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Header */}
        <CabecalhoAgenda
          abrirAgendaFullCalendar={abrirAgendaFullCalendar}
          setAgendamentoEditando={setAgendamentoEditando}
          setSlotSelecionado={setSlotSelecionado}
          setModalAberto={setModalAberto}
        />

        <div
          className={`fc-agenda-livebar ${
            realtimeConectado
              ? "fc-agenda-livebar-online"
              : "fc-agenda-livebar-warning"
          }`}
        >
          <span className="fc-agenda-live-dot" />
          Tempo real: {realtimeConectado ? "conectado" : "reconectando..."}
          {realtimeUltimoEvento ? ` | Ultimo evento: ${realtimeUltimoEvento}` : ""}
          {mensagemRealtime ? ` | ${mensagemRealtime}` : ""}
        </div>

        {/* Stats Cards */}
        <CardsResumoAgenda
          stats={stats}
        />

        <ResumoFinanceiroAdmin
          isAdmin={isAdmin}
          modoVisualizacao={modoVisualizacao}
          resumoPeriodoEhDia={resumoPeriodoEhDia}
          carregandoResumoFinanceiro={carregandoResumoFinanceiro}
          erroResumoFinanceiro={erroResumoFinanceiro}
          formatarMoedaBRL={formatarMoedaBRL}
          resumoFinanceiro={resumoFinanceiro}
          dataResumoFinanceiroLabel={dataResumoFinanceiroLabel}
        />

        {/* Filtros */}
        <AvisoReservasEmAlerta
          reservasEmAlerta={reservasEmAlerta}
          existeReservaCritica={existeReservaCritica}
          formatarDataHoraAgendamento={formatarDataHoraAgendamento}
          setAgendamentoEditando={setAgendamentoEditando}
          setSlotSelecionado={setSlotSelecionado}
          setModalAberto={setModalAberto}
        />

        <FiltrosAgenda
          setModoVisualizacao={setModoVisualizacao}
          modoVisualizacao={modoVisualizacao}
          filtroPeriodoInicio={filtroPeriodoInicio}
          setFiltroPeriodoInicio={setFiltroPeriodoInicio}
          setFiltroPeriodoFim={setFiltroPeriodoFim}
          filtroPeriodoFim={filtroPeriodoFim}
          navegarData={navegarData}
          filtroData={filtroData}
          setFiltroData={setFiltroData}
          busca={busca}
          setBusca={setBusca}
          filtroStatus={filtroStatus}
          setFiltroStatus={setFiltroStatus}
          filtroOrigemAtendimento={filtroOrigemAtendimento}
          setFiltroOrigemAtendimento={setFiltroOrigemAtendimento}
          carregarAgendamentos={carregarAgendamentos}
          loading={loading}
          filtroPacienteNome={filtroPacienteNome}
          setFiltroPacienteNome={setFiltroPacienteNome}
          filtroTutorNome={filtroTutorNome}
          setFiltroTutorNome={setFiltroTutorNome}
          filtroClinicaId={filtroClinicaId}
          setFiltroClinicaId={setFiltroClinicaId}
          carregarOpcoesClinicasFiltro={carregarOpcoesClinicasFiltro}
          carregandoClinicasFiltro={carregandoClinicasFiltro}
          opcoesClinicas={opcoesClinicas}
          filtroServicoId={filtroServicoId}
          setFiltroServicoId={setFiltroServicoId}
          carregarOpcoesServicosFiltro={carregarOpcoesServicosFiltro}
          carregandoServicosFiltro={carregandoServicosFiltro}
          opcoesServicos={opcoesServicos}
          limparFiltrosAgenda={limparFiltrosAgenda}
          periodoConsulta={periodoConsulta}
          alertasAgendaLista={alertasAgendaLista}
          agendamentos={agendamentos}
          getStatusColor={getStatusColor}
        />

        {modoVisualizacao === "lista" ? (
        <ListaAgendamentos
          agendamentosFiltrados={agendamentosFiltrados}
          busca={busca}
          setAgendamentoEditando={setAgendamentoEditando}
          setSlotSelecionado={setSlotSelecionado}
          setModalAberto={setModalAberto}
          getStatusIcon={getStatusIcon}
          obterUltimoLaudoVinculado={obterUltimoLaudoVinculado}
          podeBaixarLaudo={podeBaixarLaudo}
          obterLaudoVinculado={obterLaudoVinculado}
          ordensServicoPorAgendamento={ordensServicoPorAgendamento}
          tutoresEndereco={tutoresEndereco}
          clinicasEndereco={clinicasEndereco}
          agoraReservas={agoraReservas}
          setClienteModalAlvo={setClienteModalAlvo}
          getStatusColor={getStatusColor}
          formatarDataHoraAgendamento={formatarDataHoraAgendamento}
          abrirModalReabilitarReserva={abrirModalReabilitarReserva}
          reabilitandoReservaId={reabilitandoReservaId}
          atualizarStatus={atualizarStatus}
          atualizandoStatus={atualizandoStatus}
          abrirRecebimentoPagamentoModal={abrirRecebimentoPagamentoModal}
          recebendoPagamentoId={recebendoPagamentoId}
          abrirFluxoAtendimento={abrirFluxoAtendimento}
          abrirWazeParaDestino={abrirWazeParaDestino}
          abrirGoogleMapsParaDestino={abrirGoogleMapsParaDestino}
          abrirFluxoLaudo={abrirFluxoLaudo}
          baixarLaudoPdf={baixarLaudoPdf}
          setConfirmando={setConfirmando}
        />
        ) : (
        <PanoramicaAgenda
          modoVisualizacao={modoVisualizacao}
          formatarDiaPanoramica={formatarDiaPanoramica}
          diasPanoramica={diasPanoramica}
          jornadaPanoramicaPorDia={jornadaPanoramicaPorDia}
          slotsPanoramica={slotsPanoramica}
          mapaOcupacao={mapaOcupacao}
          isAdmin={isAdmin}
          abrirNovoNoHorario={abrirNovoNoHorario}
          agoraReservas={agoraReservas}
          setAgendamentoEditando={setAgendamentoEditando}
          setSlotSelecionado={setSlotSelecionado}
          setModalAberto={setModalAberto}
        />
        )}

        {/* Modal de Confirmação */}
        <ModalConfirmarExclusao
          confirmando={confirmando}
          setConfirmando={setConfirmando}
          excluirAgendamento={excluirAgendamento}
        />

        {/* Modal de reabilitação de reserva expirada */}
        <ModalReabilitarReserva
          modalReabilitarReserva={modalReabilitarReserva}
          prazoReabilitacaoHoras={prazoReabilitacaoHoras}
          reabilitandoReservaId={reabilitandoReservaId}
          formatarDataHoraAgendamento={formatarDataHoraAgendamento}
          setPrazoReabilitacaoHoras={setPrazoReabilitacaoHoras}
          setModalReabilitarReserva={setModalReabilitarReserva}
          confirmarReabilitacaoReserva={confirmarReabilitacaoReserva}
        />

        {/* Modal de Seleção de Tipo de Horário */}
        <ModalTipoHorario
          modalTipoHorario={modalTipoHorario}
          setTipoHorario={setTipoHorario}
          tipoHorario={tipoHorario}
          setModalTipoHorario={setModalTipoHorario}
          confirmarRealizado={confirmarRealizado}
          atualizandoStatus={atualizandoStatus}
        />

        <ModalReceberPagamento
          modalPagamentoAberto={modalPagamentoAberto}
          agendamentoPagamentoId={agendamentoPagamentoId}
          carregandoSaldoCreditoPagamento={carregandoSaldoCreditoPagamento}
          erroSaldoCreditoPagamento={erroSaldoCreditoPagamento}
          saldoCreditoClientePagamento={saldoCreditoClientePagamento}
          formatarMoedaBRL={formatarMoedaBRL}
          pagamentosRecebimento={pagamentosRecebimento}
          atualizarLinhaPagamento={atualizarLinhaPagamento}
          formasPagamentoDisponiveis={formasPagamentoDisponiveis}
          resumoPagamentoModal={resumoPagamentoModal}
          removerLinhaPagamento={removerLinhaPagamento}
          adicionarLinhaPagamento={adicionarLinhaPagamento}
          dataRecebimentoPagamento={dataRecebimentoPagamento}
          setDataRecebimentoPagamento={setDataRecebimentoPagamento}
          descontoPagamento={descontoPagamento}
          setPagamentosRecebimento={setPagamentosRecebimento}
          setDescontoPagamento={setDescontoPagamento}
          usarCreditoClientePagamento={usarCreditoClientePagamento}
          setUsarCreditoClientePagamento={setUsarCreditoClientePagamento}
          setValorCreditoUtilizadoPagamento={setValorCreditoUtilizadoPagamento}
          valorCreditoUtilizadoPagamento={valorCreditoUtilizadoPagamento}
          enviarReciboPdfWhatsAppAposRecebimento={enviarReciboPdfWhatsAppAposRecebimento}
          setEnviarReciboPdfWhatsAppAposRecebimento={setEnviarReciboPdfWhatsAppAposRecebimento}
          setBaixandoCredito={setBaixandoCredito}
          agendamentoPagamentoAtual={agendamentoPagamentoAtual}
          setSaldoCreditoClientePagamento={setSaldoCreditoClientePagamento}
          destinoCreditoExcedente={destinoCreditoExcedente}
          setDestinoCreditoExcedente={setDestinoCreditoExcedente}
          baixandoCredito={baixandoCredito}
          setModalPagamentoAberto={setModalPagamentoAberto}
          setAgendamentoPagamentoId={setAgendamentoPagamentoId}
          setCarregandoSaldoCreditoPagamento={setCarregandoSaldoCreditoPagamento}
          setErroSaldoCreditoPagamento={setErroSaldoCreditoPagamento}
          confirmarRecebimentoPagamento={confirmarRecebimentoPagamento}
          recebendoPagamentoId={recebendoPagamentoId}
          carregandoFormasPagamento={carregandoFormasPagamento}
        />

        {/* Modal de Confirmação de OS Gerada */}
        <ModalOSGerada
          osGerada={osGerada}
          setOsGerada={setOsGerada}
        />

        <NovoAgendamentoModal
          isOpen={modalAberto}
          agendamento={agendamentoEditando}
          pedidoWhatsApp={pedidoWhatsApp}
          onClose={() => {
            setModalAberto(false); setAgendamentoEditando(null); setSlotSelecionado(null); setPedidoWhatsApp(null);
            const url = new URL(window.location.href); url.searchParams.delete("pedido_whatsapp");
            window.history.replaceState(null, "", url.toString());
          }}
          onSuccess={handleAgendamentoSuccess}
          defaultDate={slotSelecionado?.data || filtroData || hojeLocal()}
          defaultTime={slotSelecionado?.hora}
          agendaSemanal={agendaSemanal}
          agendaFeriados={agendaFeriados}
          agendaExcecoes={agendaExcecoes}
          intervaloSlotMinutos={intervaloSlotMinutos}
          isAdmin={isAdmin}
        />

        {clienteModalAlvo && (
          <ClienteInfoModal
            pacienteId={clienteModalAlvo.pacienteId}
            tutorId={clienteModalAlvo.tutorId}
            onClose={() => setClienteModalAlvo(null)}
            onSaved={() => { void carregarAgendamentos(); }}
          />
        )}
      </div>
    </DashboardLayout>
  );
}
