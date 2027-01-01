"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "../layout-dashboard";
import api from "@/lib/axios";
import { avisar } from "@/lib/avisos";
import GoogleMapsAdminPanel from "@/components/google-maps/GoogleMapsAdminPanel";
import ChavesApiPanel from "@/components/configuracoes/ChavesApiPanel";
import { useRoutePerformanceReady } from "@/lib/use-route-performance-ready";
import { validarConteudoBot } from "@/lib/whatsapp-bot-painel";
import { requestPushSync, syncPushNotificationsNow } from "@/lib/usePushNotifications";
import { parseHistorico } from "@/lib/whatsapp-bot-historico";
import {
  AgendaExcecaoConfig,
  AgendaFeriadoConfig,
  AgendaSemanalConfig,
  DEFAULT_AGENDA_SEMANAL,
  normalizarAgendaExcecoes,
  normalizarAgendaFeriados,
  normalizarAgendaSemanal,
} from "@/lib/agenda-config";
import {
  AgendaRotaClinicOverrideConfig,
  AgendaRotaRegrasConfig,
  DEFAULT_AGENDA_ROTA_REGRAS,
  normalizarAgendaRotaRegras,
  normalizarDiasAFrente,
} from "@/lib/agenda-route-rules";
import {
  Settings,
  Building2,
  UserCircle,
  Save,
  Users,
  Shield,
  Activity,
} from "lucide-react";
import type {
  ConfiguracoesSistema,
  ConfiguracoesUsuario,
  PerfilPushPreset,
  PapelSistema,
  UsuarioSistema,
  UsuarioForm,
  ModuloPermissao,
  MatrizPermissaoPapel,
  AuditoriaEventoItem,
  ClinicaProntidaoWhatsapp,
  LatenciaRuntimeResumo,
  DesempenhoFrontendResumo,
} from "./tipos";
import {
  TIPOS_PUSH_AGENDA_OPCOES,
  TIPOS_PUSH_FINANCEIRO_OPCOES,
  TIPOS_PUSH_WHATSAPP_OPCOES,
  TIPOS_PUSH_OPCOES,
  TIPOS_PUSH_PRIORIDADE_ALTA_PADRAO,
  normalizarTiposPushAgenda,
  normalizarTiposPrioridadeAltaPush,
} from "./utilitarios";
import AbaMinhaConta from "./componentes/AbaMinhaConta";
import AbaDesempenho from "./componentes/AbaDesempenho";
import SecaoFormularioUsuario from "./componentes/SecaoFormularioUsuario";
import SecaoUsuariosCadastrados from "./componentes/SecaoUsuariosCadastrados";
import SecaoPermissoes from "./componentes/SecaoPermissoes";
import SecaoAuditoria from "./componentes/SecaoAuditoria";
import CartaoDadosEmpresa from "./componentes/CartaoDadosEmpresa";
import CartaoDadosFiscais from "./componentes/CartaoDadosFiscais";
import JornadaSemanal from "./componentes/JornadaSemanal";
import JornadaFeriados from "./componentes/JornadaFeriados";
import JornadaExcecoes from "./componentes/JornadaExcecoes";
import JornadaRegrasRota from "./componentes/JornadaRegrasRota";
import CartaoLogomarca from "./componentes/CartaoLogomarca";
import CartaoAssinaturaSistema from "./componentes/CartaoAssinaturaSistema";
import CartaoFortinho from "./componentes/CartaoFortinho";
import CartaoLembreteWhatsapp from "./componentes/CartaoLembreteWhatsapp";
import CartaoAtendimentoWhatsapp from "./componentes/CartaoAtendimentoWhatsapp";
import CartaoPainelBot from "./componentes/CartaoPainelBot";
import CartaoTextoRodape from "./componentes/CartaoTextoRodape";

export default function ConfiguracoesPage() {
  const router = useRouter();
  const [aba, setAba] = useState<"empresa" | "usuario" | "usuarios" | "observabilidade" | "maps">("empresa");
  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [prontidaoClinicas, setProntidaoClinicas] = useState<ClinicaProntidaoWhatsapp | null>(null);
  const [prontidaoClinicasStatus, setProntidaoClinicasStatus] = useState<"idle" | "loading" | "error">("idle");

  // Configurações da empresa
  const [configEmpresa, setConfigEmpresa] = useState<ConfiguracoesSistema>({
    nome_empresa: "Fort Cordis Cardiologia Veterinária",
    endereco: "",
    telefone: "",
    email: "",
    cidade: "Fortaleza",
    estado: "CE",
    website: "",
    tem_logomarca: false,
    tem_assinatura: false,
    texto_rodape_laudo: "Fort Cordis Cardiologia Veterinária | Fortaleza-CE",
    mostrar_logomarca: true,
    mostrar_assinatura: true,
    fortinho_habilitado: false,
    whatsapp_lembrete_automatico_habilitado: false,
    whatsapp_bot_atendimento_habilitado: false,
    whatsapp_bot_modo: "suggest",
    agenda_semanal: normalizarAgendaSemanal(DEFAULT_AGENDA_SEMANAL),
    agenda_feriados: [],
    agenda_excecoes: [],
    agenda_rota_regras: normalizarAgendaRotaRegras(DEFAULT_AGENDA_ROTA_REGRAS),
    inscricao_municipal: "",
    inscricao_estadual: "",
    cnae: "",
    regime_tributario: null,
    codigo_municipio_servico: "",
  });

  // Configurações do usuário
  const [configUsuario, setConfigUsuario] = useState<ConfiguracoesUsuario>({
    tema: "light",
    idioma: "pt-BR",
    notificacoes_email: true,
    notificacoes_push: true,
    notificacoes_push_tipos: TIPOS_PUSH_OPCOES.map((item) => item.valor),
    notificacoes_push_prioridade_alta_tipos: [...TIPOS_PUSH_PRIORIDADE_ALTA_PADRAO],
    notificacoes_push_agrupar: true,
    notificacoes_push_lembrete_pendencias: true,
    notificacoes_push_lembrete_horas: 6,
    notificacoes_push_perfil: "custom",
    tem_assinatura: false,
    crmv: "",
    especialidade: "",
  });

  // Preview de imagens
  const [previewLogo, setPreviewLogo] = useState<string | null>(null);
  const [previewAssinaturaSistema, setPreviewAssinaturaSistema] = useState<string | null>(null);
  const [previewAssinaturaUsuario, setPreviewAssinaturaUsuario] = useState<string | null>(null);
  const [usuariosSistema, setUsuariosSistema] = useState<UsuarioSistema[]>([]);
  const [papeisSistema, setPapeisSistema] = useState<PapelSistema[]>([]);
  const [carregandoUsuarios, setCarregandoUsuarios] = useState(false);
  const [salvandoUsuarioSistema, setSalvandoUsuarioSistema] = useState(false);
  const [erroUsuarios, setErroUsuarios] = useState("");
  const [erroPermissoes, setErroPermissoes] = useState("");
  const [carregandoPermissoes, setCarregandoPermissoes] = useState(false);
  const [salvandoPermissoes, setSalvandoPermissoes] = useState(false);
  const [somenteLeituraAgenda, setSomenteLeituraAgenda] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [latenciaRuntime, setLatenciaRuntime] = useState<LatenciaRuntimeResumo | null>(null);
  const [desempenhoFrontend, setDesempenhoFrontend] = useState<DesempenhoFrontendResumo | null>(null);
  const [statusLatenciaRuntime, setStatusLatenciaRuntime] = useState<"idle" | "loading" | "error">("idle");
  const [erroLatenciaRuntime, setErroLatenciaRuntime] = useState("");
  const [janelaLatenciaRuntime, setJanelaLatenciaRuntime] = useState<6 | 24 | 168>(24);
  const [modulosPermissoes, setModulosPermissoes] = useState<ModuloPermissao[]>([]);
  const [matrizPermissoes, setMatrizPermissoes] = useState<MatrizPermissaoPapel[]>([]);
  const [auditoriaItens, setAuditoriaItens] = useState<AuditoriaEventoItem[]>([]);
  const [auditoriaTotal, setAuditoriaTotal] = useState(0);
  const [auditoriaModulos, setAuditoriaModulos] = useState<string[]>([]);
  const [auditoriaAcoes, setAuditoriaAcoes] = useState<string[]>([]);
  const [carregandoAuditoria, setCarregandoAuditoria] = useState(false);
  const [erroAuditoria, setErroAuditoria] = useState("");
  const [filtroAuditoriaModulo, setFiltroAuditoriaModulo] = useState("todos");
  const [filtroAuditoriaAcao, setFiltroAuditoriaAcao] = useState("todos");
  const [filtroAuditoriaBusca, setFiltroAuditoriaBusca] = useState("");
  const [filtroAuditoriaDataInicio, setFiltroAuditoriaDataInicio] = useState("");
  const [filtroAuditoriaDataFim, setFiltroAuditoriaDataFim] = useState("");
  const [auditoriaExpandida, setAuditoriaExpandida] = useState<Record<number, boolean>>({});
  const [modoEdicaoUsuario, setModoEdicaoUsuario] = useState(false);
  const [novoFeriadoData, setNovoFeriadoData] = useState("");
  const [novoFeriadoTipo, setNovoFeriadoTipo] = useState<"local" | "nacional">("local");
  const [novoFeriadoDescricao, setNovoFeriadoDescricao] = useState("");
  const [novaExcecaoData, setNovaExcecaoData] = useState("");
  const [novaExcecaoAtiva, setNovaExcecaoAtiva] = useState(true);
  const [novaExcecaoInicio, setNovaExcecaoInicio] = useState("08:00");
  const [novaExcecaoFim, setNovaExcecaoFim] = useState("18:00");
  const [novaExcecaoMotivo, setNovaExcecaoMotivo] = useState("");
  // Painel do bot de atendimento (Fase 6)
  const [botProntidao, setBotProntidao] = useState<any>(null);
  const [botMetricas, setBotMetricas] = useState<any>(null);
  const [botConteudo, setBotConteudo] = useState<any>(null);
  const [botCarregando, setBotCarregando] = useState<string | null>(null);
  const [botErro, setBotErro] = useState<string | null>(null);
  const [botForm, setBotForm] = useState({ titulo: "", conteudo: "", fonte: "", publico: "ambos", indexar_semanticamente: false });
  const [botFormErros, setBotFormErros] = useState<string[]>([]);
  const [botSimulacao, setBotSimulacao] = useState<any>(null);
  const [botSimHistorico, setBotSimHistorico] = useState("");
  const [botSimPersona, setBotSimPersona] = useState("tutor");
  const [botSimMensagem, setBotSimMensagem] = useState("");
  const [botClinicas, setBotClinicas] = useState<any>(null);
  const [botClinicaBusca, setBotClinicaBusca] = useState("");
  const [usuarioForm, setUsuarioForm] = useState<UsuarioForm>({
    id: null,
    nome: "",
    email: "",
    senha: "",
    ativo: true,
    papeis: [],
  });

  const atualizarRegraRotaBase = (
    campo: keyof AgendaRotaRegrasConfig["base"],
    valor: string
  ) => {
    setConfigEmpresa((prev) => {
      const regras = prev.agenda_rota_regras || normalizarAgendaRotaRegras(DEFAULT_AGENDA_ROTA_REGRAS);
      let nextValue: string | number | null = valor;
      if (campo === "lat" || campo === "lng") {
        if (!valor.trim()) {
          nextValue = null;
        } else {
          const parsed = Number.parseFloat(valor.replace(",", "."));
          nextValue = Number.isFinite(parsed) ? parsed : null;
        }
      }
      return {
        ...prev,
        agenda_rota_regras: {
          ...regras,
          base: {
            ...regras.base,
            [campo]: nextValue,
          },
        },
      };
    });
  };

  const atualizarRegraRotaThreshold = (
    campo: keyof AgendaRotaRegrasConfig["thresholds"],
    valor: number
  ) => {
    setConfigEmpresa((prev) => {
      const regras = prev.agenda_rota_regras || normalizarAgendaRotaRegras(DEFAULT_AGENDA_ROTA_REGRAS);
      return {
        ...prev,
        agenda_rota_regras: {
          ...regras,
          thresholds: {
            ...regras.thresholds,
            [campo]: Number.isFinite(valor) ? valor : 0,
          },
        },
      };
    });
  };

  const atualizarRegraRotaOfferDias = (
    campo:
      | "default_first_offer_days_ahead"
      | "distant_low_frequency_first_offer_days_ahead"
      | "emergency_first_offer_days_ahead",
    valor: string
  ) => {
    setConfigEmpresa((prev) => {
      const regras = prev.agenda_rota_regras || normalizarAgendaRotaRegras(DEFAULT_AGENDA_ROTA_REGRAS);
      const fallback = regras.offer_policy[campo];
      return {
        ...prev,
        agenda_rota_regras: {
          ...regras,
          offer_policy: {
            ...regras.offer_policy,
            [campo]: normalizarDiasAFrente(valor, fallback),
          },
        },
      };
    });
  };

  const atualizarRegraRotaOfferBool = (
    campo: "allow_d2_if_anchor_exists",
    valor: boolean
  ) => {
    setConfigEmpresa((prev) => {
      const regras = prev.agenda_rota_regras || normalizarAgendaRotaRegras(DEFAULT_AGENDA_ROTA_REGRAS);
      return {
        ...prev,
        agenda_rota_regras: {
          ...regras,
          offer_policy: {
            ...regras.offer_policy,
            [campo]: valor,
          },
        },
      };
    });
  };

  const atualizarRegraRotaPolicy = (
    campo: keyof AgendaRotaRegrasConfig["route_policy"],
    valor: string | number | boolean
  ) => {
    setConfigEmpresa((prev) => {
      const regras = prev.agenda_rota_regras || normalizarAgendaRotaRegras(DEFAULT_AGENDA_ROTA_REGRAS);
      return {
        ...prev,
        agenda_rota_regras: {
          ...regras,
          route_policy: {
            ...regras.route_policy,
            [campo]: valor,
          },
        },
      };
    });
  };

  const atualizarRegraPrimeiroAtendimentoCidade = (
    cidade: keyof AgendaRotaRegrasConfig["route_policy"]["first_appointment_city_floors"],
    horario: string
  ) => {
    setConfigEmpresa((prev) => {
      const regras = prev.agenda_rota_regras || normalizarAgendaRotaRegras(DEFAULT_AGENDA_ROTA_REGRAS);
      return {
        ...prev,
        agenda_rota_regras: {
          ...regras,
          route_policy: {
            ...regras.route_policy,
            first_appointment_city_floors: {
              ...regras.route_policy.first_appointment_city_floors,
              [cidade]: horario,
            },
          },
        },
      };
    });
  };

  const atualizarRegraRotaFallback = (
    campo: keyof AgendaRotaRegrasConfig["fallback_policy"],
    valor: number | boolean
  ) => {
    setConfigEmpresa((prev) => {
      const regras = prev.agenda_rota_regras || normalizarAgendaRotaRegras(DEFAULT_AGENDA_ROTA_REGRAS);
      return {
        ...prev,
        agenda_rota_regras: {
          ...regras,
          fallback_policy: {
            ...regras.fallback_policy,
            [campo]: valor,
          },
        },
      };
    });
  };

  const atualizarRegraRenderizacaoAgenda = (
    campo: keyof AgendaRotaRegrasConfig["rendering_policy"],
    valor: string | number | boolean
  ) => {
    setConfigEmpresa((prev) => {
      const regras = prev.agenda_rota_regras || normalizarAgendaRotaRegras(DEFAULT_AGENDA_ROTA_REGRAS);
      return {
        ...prev,
        agenda_rota_regras: {
          ...regras,
          rendering_policy: {
            ...regras.rendering_policy,
            [campo]: valor,
          },
        },
      };
    });
  };

  const adicionarOverrideRota = () => {
    setConfigEmpresa((prev) => {
      const regras = prev.agenda_rota_regras || normalizarAgendaRotaRegras(DEFAULT_AGENDA_ROTA_REGRAS);
      const novo: AgendaRotaClinicOverrideConfig = {
        clinic_name: "",
        force_days_ahead: [...regras.offer_policy.distant_low_frequency_first_offer_days_ahead],
        prefer_only_when_anchor_exists: true,
        notes: "",
      };
      return {
        ...prev,
        agenda_rota_regras: {
          ...regras,
          clinic_overrides: [...(regras.clinic_overrides || []), novo],
        },
      };
    });
  };

  const removerOverrideRota = (index: number) => {
    setConfigEmpresa((prev) => {
      const regras = prev.agenda_rota_regras || normalizarAgendaRotaRegras(DEFAULT_AGENDA_ROTA_REGRAS);
      return {
        ...prev,
        agenda_rota_regras: {
          ...regras,
          clinic_overrides: (regras.clinic_overrides || []).filter((_, i) => i !== index),
        },
      };
    });
  };

  const atualizarOverrideRota = (
    index: number,
    campo: keyof AgendaRotaClinicOverrideConfig,
    valor: string | boolean
  ) => {
    setConfigEmpresa((prev) => {
      const regras = prev.agenda_rota_regras || normalizarAgendaRotaRegras(DEFAULT_AGENDA_ROTA_REGRAS);
      const overrides = [...(regras.clinic_overrides || [])];
      if (!overrides[index]) return prev;
      if (campo === "force_days_ahead") {
        overrides[index] = {
          ...overrides[index],
          force_days_ahead: normalizarDiasAFrente(
            valor,
            regras.offer_policy.distant_low_frequency_first_offer_days_ahead
          ),
        };
      } else if (campo === "prefer_only_when_anchor_exists") {
        overrides[index] = {
          ...overrides[index],
          prefer_only_when_anchor_exists: Boolean(valor),
        };
      } else if (campo === "clinic_name") {
        overrides[index] = {
          ...overrides[index],
          clinic_name: String(valor ?? ""),
        };
      } else {
        overrides[index] = {
          ...overrides[index],
          notes: String(valor ?? ""),
        };
      }
      return {
        ...prev,
        agenda_rota_regras: {
          ...regras,
          clinic_overrides: overrides,
        },
      };
    });
  };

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

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/");
      return;
    }
    setIsAdmin(usuarioEhAdmin());
    carregarConfiguracoes();
  }, [router]);

  useEffect(() => {
    if (aba === "usuarios") {
      carregarUsuariosPermissoes();
      carregarAuditoria();
    }
  }, [aba]);

  useEffect(() => {
    if (aba === "observabilidade" && isAdmin) {
      carregarLatenciaRuntime();
    }
  }, [aba, isAdmin, janelaLatenciaRuntime]);

  const carregarImagem = async (url: string): Promise<string | null> => {
    try {
      const response = await api.get(url, { responseType: 'blob' });
      return URL.createObjectURL(response.data);
    } catch (error) {
      console.error(`Erro ao carregar imagem ${url}:`, error);
      return null;
    }
  };

  const formatarDataHora = (valor?: string | null) => {
    if (!valor) return "-";
    const data = new Date(valor);
    if (Number.isNaN(data.getTime())) return "-";
    return data.toLocaleString("pt-BR");
  };

  const formatarMilissegundos = (valor?: number | null) => {
    if (typeof valor !== "number" || !Number.isFinite(valor)) return "-";
    return `${valor.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} ms`;
  };

  const carregarLatenciaRuntime = async () => {
    try {
      setStatusLatenciaRuntime("loading");
      setErroLatenciaRuntime("");
      const [httpResult, frontendResult] = await Promise.allSettled([
        api.get("/admin/observability/http-latency", {
          params: { hours: janelaLatenciaRuntime },
        }),
        api.get("/admin/observability/frontend-performance", {
          params: { hours: janelaLatenciaRuntime },
        }),
      ]);
      const falhas: string[] = [];

      if (httpResult.status === "fulfilled") {
        const payload = httpResult.value?.data || {};
        setLatenciaRuntime({
          available: payload.available === true,
          hours: Number(payload.hours) || janelaLatenciaRuntime,
          retention_days: Number(payload.retention_days) || 14,
          query_max_samples: Number(payload.query_max_samples) || 0,
          slow_request_threshold_ms: Number(payload.slow_request_threshold_ms) || 1200,
          truncated: payload.truncated === true,
          groups: Array.isArray(payload.groups)
            ? payload.groups.map((group: Record<string, any>) => ({
                ...group,
                max_ms: Number.isFinite(Number(group.max_ms)) ? Number(group.max_ms) : null,
                slow_request_count: Number(group.slow_request_count) || 0,
              }))
            : [],
        });
      } else {
        setLatenciaRuntime(null);
        falhas.push("Não foi possível carregar a telemetria da API.");
      }

      if (frontendResult.status === "fulfilled") {
        const frontendPayload = frontendResult.value?.data || {};
        setDesempenhoFrontend({
          available: frontendPayload.available === true,
          hours: Number(frontendPayload.hours) || janelaLatenciaRuntime,
          retention_days: Number(frontendPayload.retention_days) || 14,
          query_max_samples: Number(frontendPayload.query_max_samples) || 0,
          slow_content_threshold_ms: Number(frontendPayload.slow_content_threshold_ms) || 3000,
          truncated: frontendPayload.truncated === true,
          groups: Array.isArray(frontendPayload.groups) ? frontendPayload.groups : [],
        });
      } else {
        setDesempenhoFrontend(null);
        falhas.push("Não foi possível carregar a telemetria do navegador.");
      }

      setErroLatenciaRuntime(falhas.join(" "));
      setStatusLatenciaRuntime(falhas.length > 0 ? "error" : "idle");
    } catch (error: any) {
      const detalhe = error?.response?.data?.detail;
      setErroLatenciaRuntime(
        typeof detalhe === "string" ? detalhe : "Não foi possível carregar a telemetria de desempenho."
      );
      setStatusLatenciaRuntime("error");
    }
  };

  const formatarValorAuditoria = (valor: unknown): string => {
    if (valor === null || valor === undefined || valor === "") return "(vazio)";
    if (typeof valor === "object") return JSON.stringify(valor);
    return String(valor);
  };

  // registrar_auditoria segue 2 formatos: {alteracoes: {campo: {antes, depois}}}
  // para updates, ou chave-valor simples para criacao/exclusao/estado pontual.
  const renderizarDetalhesAuditoria = (detalhes?: Record<string, any>) => {
    if (!detalhes || Object.keys(detalhes).length === 0) return null;
    const { alteracoes, ...outrosCampos } = detalhes;
    const temAlteracoes = alteracoes && typeof alteracoes === "object" && !Array.isArray(alteracoes);

    return (
      <div className="space-y-3">
        {temAlteracoes ? (
          <table className="min-w-full text-xs border border-gray-200 rounded-lg overflow-hidden">
            <thead className="bg-gray-100 text-gray-500">
              <tr>
                <th className="text-left px-2 py-1 font-medium">Campo</th>
                <th className="text-left px-2 py-1 font-medium">Antes</th>
                <th className="text-left px-2 py-1 font-medium">Depois</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(alteracoes as Record<string, any>).map(([campo, valores]) => (
                <tr key={campo} className="border-t border-gray-200">
                  <td className="px-2 py-1 font-medium text-gray-700">{campo}</td>
                  <td className="px-2 py-1 text-gray-500">{formatarValorAuditoria((valores as any)?.antes)}</td>
                  <td className="px-2 py-1 text-gray-700">{formatarValorAuditoria((valores as any)?.depois)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : null}
        {Object.keys(outrosCampos).length > 0 ? (
          <div className="space-y-1 text-xs">
            {Object.entries(outrosCampos).map(([chave, valor]) => (
              <div key={chave} className="flex gap-2">
                <span className="font-medium text-gray-500">{chave}:</span>
                <span className="text-gray-700 break-all">{formatarValorAuditoria(valor)}</span>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    );
  };

  const limparFormularioUsuario = () => {
    setUsuarioForm({
      id: null,
      nome: "",
      email: "",
      senha: "",
      ativo: true,
      papeis: [],
    });
    setModoEdicaoUsuario(false);
  };

  const carregarUsuariosPermissoes = async () => {
    try {
      setCarregandoUsuarios(true);
      setCarregandoPermissoes(true);
      setErroUsuarios("");
      setErroPermissoes("");
      const [respPapeis, respUsuarios, respPermissoes] = await Promise.all([
        api.get("/admin/papeis"),
        api.get("/admin/usuarios"),
        api.get("/admin/permissoes"),
      ]);
      setPapeisSistema(Array.isArray(respPapeis.data) ? respPapeis.data : []);
      setUsuariosSistema(Array.isArray(respUsuarios.data) ? respUsuarios.data : []);
      const payloadPermissoes = respPermissoes?.data || {};
      setModulosPermissoes(Array.isArray(payloadPermissoes.modulos) ? payloadPermissoes.modulos : []);
      setMatrizPermissoes(Array.isArray(payloadPermissoes.papeis) ? payloadPermissoes.papeis : []);
    } catch (error: any) {
      const detalhe = error?.response?.data?.detail;
      const mensagem = typeof detalhe === "string" ? detalhe : "Erro ao carregar usuarios e permissoes.";
      setErroUsuarios(mensagem);
      setErroPermissoes(mensagem);
    } finally {
      setCarregandoUsuarios(false);
      setCarregandoPermissoes(false);
    }
  };

  const alternarPermissao = (
    papelId: number,
    modulo: string,
    campo: "visualizar" | "editar" | "excluir"
  ) => {
    setMatrizPermissoes((anterior) =>
      anterior.map((papel) => {
        if (papel.id !== papelId) return papel;
        const existe = papel.permissoes.some((perm) => perm.modulo === modulo);
        const permissoesAtualizadas = existe
          ? papel.permissoes.map((perm) =>
              perm.modulo === modulo ? { ...perm, [campo]: !perm[campo] } : perm
            )
          : [...papel.permissoes, { modulo, visualizar: false, editar: false, excluir: false, [campo]: true }];

        return {
          ...papel,
          permissoes: permissoesAtualizadas,
        };
      })
    );
  };

  const salvarPermissoes = async () => {
    const itens = matrizPermissoes.flatMap((papel) =>
      papel.permissoes.map((perm) => ({
        papel_id: papel.id,
        modulo: perm.modulo,
        visualizar: !!perm.visualizar,
        editar: !!perm.editar,
        excluir: !!perm.excluir,
      }))
    );

    if (itens.length === 0) {
      avisar.atencao("Nao ha permissoes para salvar.");
      return;
    }

    try {
      setSalvandoPermissoes(true);
      await api.put("/admin/permissoes", { itens });
      avisar.sucesso("Permissoes salvas com sucesso.");
    } catch (error: any) {
      const detalhe = error?.response?.data?.detail;
      avisar.erro(typeof detalhe === "string" ? detalhe : "Erro ao salvar permissoes.");
    } finally {
      setSalvandoPermissoes(false);
    }
  };

  const alternarPapelFormulario = (nomePapel: string) => {
    setUsuarioForm((anterior) => {
      const jaSelecionado = anterior.papeis.includes(nomePapel);
      if (jaSelecionado) {
        return {
          ...anterior,
          papeis: anterior.papeis.filter((papel) => papel !== nomePapel),
        };
      }
      return { ...anterior, papeis: [...anterior.papeis, nomePapel] };
    });
  };

  const editarUsuario = (usuario: UsuarioSistema) => {
    setModoEdicaoUsuario(true);
    setUsuarioForm({
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      senha: "",
      ativo: usuario.ativo === 1,
      papeis: usuario.papeis || [],
    });
  };

  const salvarUsuarioSistema = async () => {
    const nome = usuarioForm.nome.trim();
    const email = usuarioForm.email.trim().toLowerCase();
    const senha = usuarioForm.senha.trim();

    if (!nome || !email) {
      avisar.atencao("Informe nome e email.");
      return;
    }

    if (!modoEdicaoUsuario && !senha) {
      avisar.atencao("Informe a senha para criar o usuario.");
      return;
    }

    const payload: Record<string, any> = {
      nome,
      email,
      ativo: usuarioForm.ativo ? 1 : 0,
      papeis: usuarioForm.papeis,
    };

    if (senha) {
      payload.senha = senha;
    }

    try {
      setSalvandoUsuarioSistema(true);
      if (modoEdicaoUsuario && usuarioForm.id) {
        await api.put(`/admin/usuarios/${usuarioForm.id}`, payload);
        avisar.sucesso("Usuario atualizado com sucesso.");
      } else {
        await api.post("/admin/usuarios", payload);
        avisar.sucesso("Usuario criado com sucesso.");
      }
      limparFormularioUsuario();
      await Promise.all([carregarUsuariosPermissoes(), carregarAuditoria()]);
    } catch (error: any) {
      const detalhe = error?.response?.data?.detail;
      avisar.erro(typeof detalhe === "string" ? detalhe : "Erro ao salvar usuario.");
    } finally {
      setSalvandoUsuarioSistema(false);
    }
  };

  const desativarUsuario = async (usuario: UsuarioSistema) => {
    if (!confirm(`Deseja desativar o usuario ${usuario.nome}?`)) {
      return;
    }

    try {
      await api.delete(`/admin/usuarios/${usuario.id}`);
      if (usuarioForm.id === usuario.id) {
        limparFormularioUsuario();
      }
      await Promise.all([carregarUsuariosPermissoes(), carregarAuditoria()]);
      avisar.sucesso("Usuario desativado.");
    } catch (error: any) {
      const detalhe = error?.response?.data?.detail;
      avisar.erro(typeof detalhe === "string" ? detalhe : "Erro ao desativar usuario.");
    }
  };

  const carregarConfiguracoes = async () => {
    try {
      setLoading(true);

      try {
        // Carrega configuracoes completas da empresa (quando permitido).
        const respEmpresa = await api.get("/configuracoes");
        if (respEmpresa.data) {
          setConfigEmpresa((prev) => ({
            ...prev,
            ...respEmpresa.data,
            agenda_semanal: normalizarAgendaSemanal(respEmpresa.data?.agenda_semanal),
            agenda_feriados: normalizarAgendaFeriados(respEmpresa.data?.agenda_feriados),
            agenda_excecoes: normalizarAgendaExcecoes(respEmpresa.data?.agenda_excecoes),
            agenda_rota_regras: normalizarAgendaRotaRegras(respEmpresa.data?.agenda_rota_regras),
          }));

          // Carregar preview da logomarca se existir
          if (respEmpresa.data.tem_logomarca) {
            const logoUrl = await carregarImagem("/configuracoes/logomarca");
            if (logoUrl) setPreviewLogo(logoUrl);
          }

          // Carregar preview da assinatura do sistema se existir
          if (respEmpresa.data.tem_assinatura) {
            const assUrl = await carregarImagem("/configuracoes/assinatura");
            if (assUrl) setPreviewAssinaturaSistema(assUrl);
          }
        }
        setSomenteLeituraAgenda(false);
      } catch (errorEmpresa: any) {
        if (errorEmpresa?.response?.status === 403) {
          // Sem permissao de Configuracoes: exibe agenda em modo leitura.
          setSomenteLeituraAgenda(true);
        } else {
          console.error("Erro ao carregar configuracoes da empresa:", errorEmpresa);
        }
      }

      try {
        // Fonte unica do funcionamento da agenda (mesma regra da tela Agenda).
        const respAgenda = await api.get("/agenda/configuracao");
        setConfigEmpresa((prev) => ({
          ...prev,
          agenda_semanal: normalizarAgendaSemanal(respAgenda.data?.agenda_semanal),
          agenda_feriados: normalizarAgendaFeriados(respAgenda.data?.agenda_feriados),
          agenda_excecoes: normalizarAgendaExcecoes(respAgenda.data?.agenda_excecoes),
          agenda_rota_regras: normalizarAgendaRotaRegras(respAgenda.data?.agenda_rota_regras),
        }));
      } catch (errorAgenda) {
        console.error("Erro ao carregar funcionamento da agenda:", errorAgenda);
      }

      // Carregar configuracoes do usuario
      const respUsuario = await api.get("/configuracoes/usuario");
      if (respUsuario.data) {
        const lembreteHoras = Number(respUsuario.data?.notificacoes_push_lembrete_horas ?? 6);
        setConfigUsuario((prev) => ({
          ...prev,
          ...respUsuario.data,
          notificacoes_push_tipos: normalizarTiposPushAgenda(respUsuario.data?.notificacoes_push_tipos),
          notificacoes_push_prioridade_alta_tipos: normalizarTiposPrioridadeAltaPush(
            respUsuario.data?.notificacoes_push_prioridade_alta_tipos
          ),
          notificacoes_push_agrupar: respUsuario.data?.notificacoes_push_agrupar !== false,
          notificacoes_push_lembrete_pendencias:
            respUsuario.data?.notificacoes_push_lembrete_pendencias !== false,
          notificacoes_push_lembrete_horas: Number.isFinite(lembreteHoras)
            ? Math.min(168, Math.max(1, Math.round(lembreteHoras)))
            : 6,
          notificacoes_push_perfil: String(respUsuario.data?.notificacoes_push_perfil || "custom"),
        }));

        // Carregar preview da assinatura do usuario se existir
        if (respUsuario.data.tem_assinatura) {
          const assUrl = await carregarImagem("/configuracoes/usuario/assinatura");
          if (assUrl) setPreviewAssinaturaUsuario(assUrl);
        }
      }
    } catch (error) {
      console.error("Erro ao carregar configuracoes:", error);
    } finally {
      setLoading(false);
    }
  };

  const carregarAuditoria = async () => {
    try {
      setCarregandoAuditoria(true);
      setErroAuditoria("");
      const params: Record<string, any> = { limit: 200 };
      if (filtroAuditoriaModulo !== "todos") params.modulo = filtroAuditoriaModulo;
      if (filtroAuditoriaAcao !== "todos") params.acao = filtroAuditoriaAcao;
      if (filtroAuditoriaBusca.trim()) params.busca = filtroAuditoriaBusca.trim();
      if (filtroAuditoriaDataInicio) params.data_inicio = filtroAuditoriaDataInicio;
      if (filtroAuditoriaDataFim) params.data_fim = filtroAuditoriaDataFim;

      const resp = await api.get("/admin/auditoria", { params });
      const payload = resp?.data || {};
      setAuditoriaItens(Array.isArray(payload.items) ? payload.items : []);
      setAuditoriaTotal(Number(payload.total || 0));
      setAuditoriaModulos(Array.isArray(payload.modulos) ? payload.modulos : []);
      setAuditoriaAcoes(Array.isArray(payload.acoes) ? payload.acoes : []);
    } catch (error: any) {
      const detalhe = error?.response?.data?.detail;
      setErroAuditoria(typeof detalhe === "string" ? detalhe : "Erro ao carregar auditoria.");
    } finally {
      setCarregandoAuditoria(false);
    }
  };

  const verificarProntidaoClinicas = async () => {
    try {
      setProntidaoClinicasStatus("loading");
      const resp = await api.get("/agenda/whatsapp/lembrete-clinicas-prontidao");
      setProntidaoClinicas(resp?.data || null);
      setProntidaoClinicasStatus("idle");
    } catch {
      setProntidaoClinicas(null);
      setProntidaoClinicasStatus("error");
    }
  };

  const carregarBotProntidao = async () => {
    try {
      setBotCarregando("prontidao");
      setBotErro(null);
      const { data } = await api.get("/whatsapp/bot/prontidao");
      setBotProntidao(data);
    } catch {
      setBotErro("Não foi possível carregar a prontidão do bot.");
    } finally {
      setBotCarregando(null);
    }
  };

  const carregarBotClinicas = async () => {
    try {
      setBotCarregando("clinicas");
      setBotErro(null);
      const { data } = await api.get("/whatsapp/bot/clinicas");
      setBotClinicas(data);
    } catch {
      setBotErro("Não foi possível carregar a participação das clínicas.");
    } finally {
      setBotCarregando(null);
    }
  };

  const alterarModoDaClinica = async (clinicaId: number, modo: string) => {
    try {
      setBotCarregando(`clinica-${clinicaId}`);
      setBotErro(null);
      await api.put(`/whatsapp/bot/clinicas/${clinicaId}`, { modo });
      await carregarBotClinicas();
    } catch {
      setBotErro("Não foi possível alterar a participação desta clínica.");
    } finally {
      setBotCarregando(null);
    }
  };

  const removerMarcacaoDaClinica = async (clinicaId: number) => {
    try {
      setBotCarregando(`clinica-${clinicaId}`);
      setBotErro(null);
      await api.delete(`/whatsapp/bot/clinicas/${clinicaId}`);
      await carregarBotClinicas();
    } catch {
      setBotErro("Não foi possível remover a marcação desta clínica.");
    } finally {
      setBotCarregando(null);
    }
  };

  const alterarParticipacao = async (participacao: string) => {
    try {
      setBotCarregando("participacao");
      setBotErro(null);
      await api.put("/configuracoes", { whatsapp_bot_participacao: participacao });
      await carregarBotClinicas();
    } catch {
      setBotErro("Não foi possível alterar a postura de participação. Só admin pode.");
    } finally {
      setBotCarregando(null);
    }
  };

  const carregarBotMetricas = async () => {
    try {
      setBotCarregando("metricas");
      setBotErro(null);
      const { data } = await api.get("/whatsapp/bot/metricas", { params: { dias: 7 } });
      setBotMetricas(data);
    } catch {
      setBotErro("Não foi possível carregar as métricas do bot.");
    } finally {
      setBotCarregando(null);
    }
  };

  const carregarBotConteudo = async () => {
    try {
      setBotCarregando("conteudo");
      setBotErro(null);
      const { data } = await api.get("/whatsapp/bot/conhecimento");
      setBotConteudo(data);
    } catch {
      setBotErro("Não foi possível carregar o conteúdo do bot.");
    } finally {
      setBotCarregando(null);
    }
  };

  const salvarBotConteudo = async () => {
    const validacao = validarConteudoBot(botForm);
    setBotFormErros(validacao.erros);
    if (!validacao.valido) return;
    try {
      setBotCarregando("salvar-conteudo");
      setBotErro(null);
      await api.post("/whatsapp/bot/conhecimento", botForm);
      setBotForm({ titulo: "", conteudo: "", fonte: "", publico: "ambos", indexar_semanticamente: false });
      await carregarBotConteudo();
      await carregarBotProntidao();
    } catch {
      setBotErro("Não foi possível salvar o conteúdo. Conteúdo idêntico a outro já cadastrado é recusado.");
    } finally {
      setBotCarregando(null);
    }
  };

  const simularBot = async () => {
    if (botSimMensagem.trim().length < 3) return;
    try {
      setBotCarregando("simular");
      setBotErro(null);
      setBotSimulacao(null);
      const { data } = await api.post("/whatsapp/bot/simular", {
        mensagem: botSimMensagem,
        persona: botSimPersona,
        historico: parseHistorico(botSimHistorico),
      });
      setBotSimulacao(data);
    } catch {
      setBotErro("Não foi possível simular. A simulação faz chamada real de IA e pode ter falhado no provedor.");
    } finally {
      setBotCarregando(null);
    }
  };

  const salvarConfigEmpresa = async () => {
    try {
      setSalvando(true);
      const payload: Record<string, any> = {
        ...configEmpresa,
        agenda_semanal: normalizarAgendaSemanal(configEmpresa.agenda_semanal),
        agenda_feriados: normalizarAgendaFeriados(configEmpresa.agenda_feriados),
        agenda_excecoes: normalizarAgendaExcecoes(configEmpresa.agenda_excecoes),
        agenda_rota_regras: normalizarAgendaRotaRegras(configEmpresa.agenda_rota_regras),
      };
      if (!isAdmin) {
        delete payload.fortinho_habilitado;
        delete payload.whatsapp_lembrete_automatico_habilitado;
        delete payload.whatsapp_bot_atendimento_habilitado;
        delete payload.whatsapp_bot_modo;
      }
      await api.put("/configuracoes", payload);
      setConfigEmpresa((prev) => ({
        ...prev,
        agenda_semanal: payload.agenda_semanal,
        agenda_feriados: payload.agenda_feriados,
        agenda_excecoes: payload.agenda_excecoes,
        agenda_rota_regras: payload.agenda_rota_regras,
      }));
      avisar.sucesso("Configurações da empresa salvas com sucesso!");
    } catch (error) {
      avisar.erro("Erro ao salvar configurações da empresa.");
    } finally {
      setSalvando(false);
    }
  };

  const atualizarJornadaDia = (
    dia: keyof AgendaSemanalConfig,
    campo: "ativo" | "inicio" | "fim",
    valor: boolean | string
  ) => {
    setConfigEmpresa((prev) => {
      const agendaAtual = normalizarAgendaSemanal(prev.agenda_semanal);
      const diaAtual = agendaAtual[dia];
      return {
        ...prev,
        agenda_semanal: {
          ...agendaAtual,
          [dia]: {
            ...diaAtual,
            [campo]: valor,
          },
        },
      };
    });
  };

  const adicionarFeriado = () => {
    if (!novoFeriadoData) {
      avisar.atencao("Selecione a data do feriado.");
      return;
    }

    const novoItem: AgendaFeriadoConfig = {
      data: novoFeriadoData,
      tipo: novoFeriadoTipo,
      descricao: novoFeriadoDescricao.trim(),
    };

    setConfigEmpresa((prev) => ({
      ...prev,
      agenda_feriados: normalizarAgendaFeriados([...prev.agenda_feriados, novoItem]),
    }));
    setNovoFeriadoData("");
    setNovoFeriadoDescricao("");
    setNovoFeriadoTipo("local");
  };

  const removerFeriado = (data: string) => {
    setConfigEmpresa((prev) => ({
      ...prev,
      agenda_feriados: prev.agenda_feriados.filter((item) => item.data !== data),
    }));
  };

  const adicionarExcecao = () => {
    if (!novaExcecaoData) {
      avisar.atencao("Selecione a data da excecao.");
      return;
    }

    const novaExcecao: AgendaExcecaoConfig = {
      data: novaExcecaoData,
      ativo: novaExcecaoAtiva,
      inicio: novaExcecaoInicio,
      fim: novaExcecaoFim,
      motivo: novaExcecaoMotivo.trim(),
    };

    setConfigEmpresa((prev) => ({
      ...prev,
      agenda_excecoes: normalizarAgendaExcecoes([...prev.agenda_excecoes, novaExcecao]),
    }));
    setNovaExcecaoData("");
    setNovaExcecaoAtiva(true);
    setNovaExcecaoInicio("08:00");
    setNovaExcecaoFim("18:00");
    setNovaExcecaoMotivo("");
  };

  const removerExcecao = (data: string) => {
    setConfigEmpresa((prev) => ({
      ...prev,
      agenda_excecoes: prev.agenda_excecoes.filter((item) => item.data !== data),
    }));
  };

  const alternarTipoPushAgenda = (tipo: string) => {
    setConfigUsuario((prev) => {
      const atuais = normalizarTiposPushAgenda(prev.notificacoes_push_tipos);
      const existe = atuais.includes(tipo);
      const atualizados = existe
        ? atuais.filter((item) => item !== tipo)
        : [...atuais, tipo];

      const ordenados = TIPOS_PUSH_AGENDA_OPCOES
        .map((item) => item.valor)
        .filter((item) => atualizados.includes(item));

      const ordenadosFinanceiro = TIPOS_PUSH_FINANCEIRO_OPCOES
        .map((item) => item.valor)
        .filter((item) => atualizados.includes(item));

      const ordenadosWhatsApp = TIPOS_PUSH_WHATSAPP_OPCOES
        .map((item) => item.valor)
        .filter((item) => atualizados.includes(item));

      return {
        ...prev,
        notificacoes_push_tipos: [...ordenados, ...ordenadosFinanceiro, ...ordenadosWhatsApp],
        notificacoes_push_perfil: "custom",
      };
    });
  };

  const alternarTipoPrioridadeAltaPush = (tipo: string) => {
    setConfigUsuario((prev) => {
      const atuais = normalizarTiposPrioridadeAltaPush(prev.notificacoes_push_prioridade_alta_tipos);
      const existe = atuais.includes(tipo);
      const atualizados = existe
        ? atuais.filter((item) => item !== tipo)
        : [...atuais, tipo];
      const ordenados = TIPOS_PUSH_OPCOES.map((item) => item.valor).filter((item) => atualizados.includes(item));
      return {
        ...prev,
        notificacoes_push_prioridade_alta_tipos: ordenados,
        notificacoes_push_perfil: "custom",
      };
    });
  };

  const aplicarPerfilPush = (preset: PerfilPushPreset) => {
    setConfigUsuario((prev) => ({
      ...prev,
      notificacoes_push_tipos: normalizarTiposPushAgenda(preset.tipos),
      notificacoes_push_prioridade_alta_tipos: normalizarTiposPrioridadeAltaPush(preset.alta_prioridade),
      notificacoes_push_agrupar: preset.agrupar,
      notificacoes_push_lembrete_pendencias: preset.lembrete_pendencias,
      notificacoes_push_lembrete_horas: preset.lembrete_horas,
      notificacoes_push_perfil: preset.perfil,
    }));
  };

  const salvarConfigUsuario = async () => {
    try {
      setSalvando(true);
      const lembreteHoras = Number(configUsuario.notificacoes_push_lembrete_horas || 6);
      let proximaConfig = {
        ...configUsuario,
        notificacoes_push_tipos: normalizarTiposPushAgenda(configUsuario.notificacoes_push_tipos),
        notificacoes_push_prioridade_alta_tipos: normalizarTiposPrioridadeAltaPush(
          configUsuario.notificacoes_push_prioridade_alta_tipos
        ),
        notificacoes_push_lembrete_horas: Number.isFinite(lembreteHoras)
          ? Math.min(168, Math.max(1, Math.round(lembreteHoras)))
          : 6,
        notificacoes_push_perfil: String(configUsuario.notificacoes_push_perfil || "custom").toLowerCase(),
      };

      if (proximaConfig.notificacoes_push && proximaConfig.notificacoes_push_tipos.length === 0) {
        avisar.atencao("Selecione pelo menos um tipo de evento para notificacao push.");
        return;
      }
      if (
        proximaConfig.notificacoes_push &&
        proximaConfig.notificacoes_push_lembrete_pendencias &&
        (proximaConfig.notificacoes_push_lembrete_horas < 1 ||
          proximaConfig.notificacoes_push_lembrete_horas > 168)
      ) {
        avisar.atencao("Defina o lembrete de pendencia entre 1 e 168 horas.");
        return;
      }

      if (proximaConfig.notificacoes_push && typeof window !== "undefined") {
        const suportaPushWeb =
          window.isSecureContext &&
          "Notification" in window &&
          "serviceWorker" in navigator &&
          "PushManager" in window;

        if (!suportaPushWeb) {
          proximaConfig = { ...proximaConfig, notificacoes_push: false };
          setConfigUsuario(proximaConfig);
          avisar.atencao("Este navegador/URL nao suporta push web. Use localhost ou HTTPS.");
        } else if (Notification.permission === "default") {
          const permissao = await Notification.requestPermission();
          if (permissao !== "granted") {
            proximaConfig = { ...proximaConfig, notificacoes_push: false };
            setConfigUsuario(proximaConfig);
            avisar.atencao("Permissao de notificacoes nao concedida. Push foi desativado.");
          }
        } else if (Notification.permission === "denied") {
          proximaConfig = { ...proximaConfig, notificacoes_push: false };
          setConfigUsuario(proximaConfig);
          avisar.atencao("Notificacoes bloqueadas no navegador para este site.");
        }
      }

      await api.put("/configuracoes/usuario", proximaConfig);
      await syncPushNotificationsNow(false);
      requestPushSync(proximaConfig.notificacoes_push);
      avisar.sucesso("Configurações pessoais salvas com sucesso!");
    } catch (error) {
      avisar.erro("Erro ao salvar configurações pessoais.");
    } finally {
      setSalvando(false);
    }
  };

  const handleUploadLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      avisar.atencao("Arquivo muito grande. Máximo: 5MB");
      return;
    }

    const formData = new FormData();
    formData.append("arquivo", file);

    try {
      await api.post("/configuracoes/logomarca", formData);
      
      // Criar preview local
      const reader = new FileReader();
      reader.onloadend = () => setPreviewLogo(reader.result as string);
      reader.readAsDataURL(file);
      
      setConfigEmpresa((prev) => ({ ...prev, tem_logomarca: true }));
      avisar.sucesso("Logomarca atualizada com sucesso!");
    } catch (error) {
      avisar.erro("Erro ao fazer upload da logomarca.");
    }
  };

  const handleUploadAssinaturaSistema = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      avisar.atencao("Arquivo muito grande. Máximo: 5MB");
      return;
    }

    const formData = new FormData();
    formData.append("arquivo", file);

    try {
      await api.post("/configuracoes/assinatura", formData);
      
      const reader = new FileReader();
      reader.onloadend = () => setPreviewAssinaturaSistema(reader.result as string);
      reader.readAsDataURL(file);
      
      setConfigEmpresa((prev) => ({ ...prev, tem_assinatura: true }));
      avisar.sucesso("Assinatura do sistema atualizada com sucesso!");
    } catch (error) {
      avisar.erro("Erro ao fazer upload da assinatura.");
    }
  };

  const handleUploadAssinaturaUsuario = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      avisar.atencao("Arquivo muito grande. Máximo: 5MB");
      return;
    }

    const formData = new FormData();
    formData.append("arquivo", file);

    try {
      await api.post("/configuracoes/usuario/assinatura", formData);
      
      const reader = new FileReader();
      reader.onloadend = () => setPreviewAssinaturaUsuario(reader.result as string);
      reader.readAsDataURL(file);
      
      setConfigUsuario((prev) => ({ ...prev, tem_assinatura: true }));
      avisar.sucesso("Assinatura pessoal atualizada com sucesso!");
    } catch (error) {
      avisar.erro("Erro ao fazer upload da assinatura pessoal.");
    }
  };

  const removerLogo = async () => {
    if (!confirm("Tem certeza que deseja remover a logomarca?")) return;
    
    try {
      await api.delete("/configuracoes/logomarca");
      setPreviewLogo(null);
      setConfigEmpresa((prev) => ({ ...prev, tem_logomarca: false }));
      avisar.sucesso("Logomarca removida com sucesso!");
    } catch (error) {
      avisar.erro("Erro ao remover logomarca.");
    }
  };

  const removerAssinaturaSistema = async () => {
    if (!confirm("Tem certeza que deseja remover a assinatura do sistema?")) return;
    
    try {
      await api.delete("/configuracoes/assinatura");
      setPreviewAssinaturaSistema(null);
      setConfigEmpresa((prev) => ({ ...prev, tem_assinatura: false }));
      avisar.sucesso("Assinatura removida com sucesso!");
    } catch (error) {
      avisar.erro("Erro ao remover assinatura.");
    }
  };

  const agendaSemanalAtual = normalizarAgendaSemanal(configEmpresa.agenda_semanal);
  const agendaRotaRegrasAtual =
    configEmpresa.agenda_rota_regras || normalizarAgendaRotaRegras(DEFAULT_AGENDA_ROTA_REGRAS);

  useRoutePerformanceReady(loading);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="fc-settings-page">
          <div className="fc-settings-loading">
            <span aria-hidden="true" />
            Carregando configurações...
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="fc-settings-page">
        <div className="fc-settings-header">
          <div>
            <span className="fc-settings-kicker">
              <Settings className="h-4 w-4" />
              Governança do sistema
            </span>
            <h1>Configurações</h1>
            <p>Gerencie identidade, operação, preferências e acessos da Fort Cordis.</p>
          </div>
          <div className="fc-settings-context">
            <Shield className="h-5 w-5" />
            <span>Área atual</span>
            <strong>
              {aba === "empresa"
                ? "Empresa"
                : aba === "usuario"
                  ? "Minha conta"
                  : aba === "usuarios"
                    ? "Usuários"
                    : aba === "maps" ? "Google Maps" : "Desempenho"}
            </strong>
          </div>
        </div>

        <div className="fc-settings-tabs" role="tablist" aria-label="Áreas de configuração">
          <button
            type="button"
            role="tab"
            aria-selected={aba === "empresa"}
            onClick={() => setAba("empresa")}
            className={`fc-settings-tab ${aba === "empresa" ? "fc-settings-tab-active" : ""}`}
          >
            <Building2 className="w-4 h-4" />
            Empresa
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={aba === "usuario"}
            onClick={() => setAba("usuario")}
            className={`fc-settings-tab ${aba === "usuario" ? "fc-settings-tab-active" : ""}`}
          >
            <UserCircle className="w-4 h-4" />
            Minha Conta
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={aba === "usuarios"}
            onClick={() => setAba("usuarios")}
            className={`fc-settings-tab ${aba === "usuarios" ? "fc-settings-tab-active" : ""}`}
          >
            <Users className="w-4 h-4" />
            Usuários
          </button>
          {isAdmin ? (
            <button
              type="button"
              role="tab"
              aria-selected={aba === "observabilidade"}
              onClick={() => setAba("observabilidade")}
              className={`fc-settings-tab ${aba === "observabilidade" ? "fc-settings-tab-active" : ""}`}
            >
              <Activity className="w-4 h-4" />
              Desempenho
            </button>
          ) : null}
          {isAdmin && <button type="button" role="tab" aria-selected={aba === "maps"} onClick={() => setAba("maps")} className={`fc-settings-tab ${aba === "maps" ? "fc-settings-tab-active" : ""}`}><Shield className="w-4 h-4" />Custos Google Maps</button>}
        </div>

        {aba === "maps" && isAdmin && <GoogleMapsAdminPanel />}

        {aba === "empresa" && (
          <div className="fc-settings-content fc-settings-company">
            {/* Dados da Empresa */}
            <CartaoDadosEmpresa
              configEmpresa={configEmpresa}
              setConfigEmpresa={setConfigEmpresa}
              salvarConfigEmpresa={salvarConfigEmpresa}
              salvando={salvando}
            />

            {/* Dados Fiscais (ISS / NFS-e) */}
            <CartaoDadosFiscais
              configEmpresa={configEmpresa}
              setConfigEmpresa={setConfigEmpresa}
              salvarConfigEmpresa={salvarConfigEmpresa}
              salvando={salvando}
            />

            {/* Jornada da Agenda */}
            <div className="fc-settings-card">
              <h2 className="text-lg font-semibold mb-2">Funcionamento da Agenda</h2>
              {somenteLeituraAgenda && (
                <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded px-3 py-2 mb-3">
                  Visualizacao em modo leitura para este perfil. Edicao disponivel apenas com permissao em Configuracoes.
                </p>
              )}
              <p className="text-sm text-gray-500 mb-4">
                Defina abertura/fechamento por dia da semana e os feriados (local ou nacional) em que a agenda fica fechada.
              </p>

              <JornadaSemanal
                agendaSemanalAtual={agendaSemanalAtual}
                somenteLeituraAgenda={somenteLeituraAgenda}
                atualizarJornadaDia={atualizarJornadaDia}
              />

              <JornadaFeriados
                novoFeriadoData={novoFeriadoData}
                somenteLeituraAgenda={somenteLeituraAgenda}
                setNovoFeriadoData={setNovoFeriadoData}
                novoFeriadoTipo={novoFeriadoTipo}
                setNovoFeriadoTipo={setNovoFeriadoTipo}
                novoFeriadoDescricao={novoFeriadoDescricao}
                setNovoFeriadoDescricao={setNovoFeriadoDescricao}
                adicionarFeriado={adicionarFeriado}
                configEmpresa={configEmpresa}
                removerFeriado={removerFeriado}
              />

              <JornadaExcecoes
                novaExcecaoData={novaExcecaoData}
                somenteLeituraAgenda={somenteLeituraAgenda}
                setNovaExcecaoData={setNovaExcecaoData}
                novaExcecaoAtiva={novaExcecaoAtiva}
                setNovaExcecaoAtiva={setNovaExcecaoAtiva}
                novaExcecaoInicio={novaExcecaoInicio}
                setNovaExcecaoInicio={setNovaExcecaoInicio}
                novaExcecaoFim={novaExcecaoFim}
                setNovaExcecaoFim={setNovaExcecaoFim}
                adicionarExcecao={adicionarExcecao}
                novaExcecaoMotivo={novaExcecaoMotivo}
                setNovaExcecaoMotivo={setNovaExcecaoMotivo}
                configEmpresa={configEmpresa}
                removerExcecao={removerExcecao}
              />

              <JornadaRegrasRota
                agendaRotaRegrasAtual={agendaRotaRegrasAtual}
                somenteLeituraAgenda={somenteLeituraAgenda}
                atualizarRegraRotaBase={atualizarRegraRotaBase}
                atualizarRegraPrimeiroAtendimentoCidade={atualizarRegraPrimeiroAtendimentoCidade}
                atualizarRegraRenderizacaoAgenda={atualizarRegraRenderizacaoAgenda}
                atualizarRegraRotaThreshold={atualizarRegraRotaThreshold}
                atualizarRegraRotaPolicy={atualizarRegraRotaPolicy}
                atualizarRegraRotaOfferDias={atualizarRegraRotaOfferDias}
                atualizarRegraRotaOfferBool={atualizarRegraRotaOfferBool}
                atualizarRegraRotaFallback={atualizarRegraRotaFallback}
                adicionarOverrideRota={adicionarOverrideRota}
                atualizarOverrideRota={atualizarOverrideRota}
                removerOverrideRota={removerOverrideRota}
              />

              <div className="mt-4">
                <button
                  onClick={salvarConfigEmpresa}
                  disabled={salvando || somenteLeituraAgenda}
                  className="flex items-center gap-2 px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  {salvando ? "Salvando..." : "Salvar funcionamento da agenda"}
                </button>
              </div>
            </div>

            {/* Logomarca */}
            <CartaoLogomarca
              previewLogo={previewLogo}
              handleUploadLogo={handleUploadLogo}
              removerLogo={removerLogo}
              configEmpresa={configEmpresa}
              setConfigEmpresa={setConfigEmpresa}
            />

            {/* Assinatura do Sistema */}
            <CartaoAssinaturaSistema
              previewAssinaturaSistema={previewAssinaturaSistema}
              handleUploadAssinaturaSistema={handleUploadAssinaturaSistema}
              removerAssinaturaSistema={removerAssinaturaSistema}
              configEmpresa={configEmpresa}
              setConfigEmpresa={setConfigEmpresa}
            />

            {/* Fortinho */}
            <CartaoFortinho
              configEmpresa={configEmpresa}
              isAdmin={isAdmin}
              setConfigEmpresa={setConfigEmpresa}
            />

            {/* Lembrete automatico WhatsApp */}
            <CartaoLembreteWhatsapp
              configEmpresa={configEmpresa}
              isAdmin={isAdmin}
              setConfigEmpresa={setConfigEmpresa}
              verificarProntidaoClinicas={verificarProntidaoClinicas}
              prontidaoClinicasStatus={prontidaoClinicasStatus}
              prontidaoClinicas={prontidaoClinicas}
            />

            {/* Atendimento automatico WhatsApp */}
            <CartaoAtendimentoWhatsapp
              configEmpresa={configEmpresa}
              isAdmin={isAdmin}
              setConfigEmpresa={setConfigEmpresa}
              salvarConfigEmpresa={salvarConfigEmpresa}
              salvando={salvando}
            />

            {/* Painel do bot de atendimento (Fase 6) */}
            <CartaoPainelBot
              botErro={botErro}
              carregarBotClinicas={carregarBotClinicas}
              botCarregando={botCarregando}
              botClinicas={botClinicas}
              alterarParticipacao={alterarParticipacao}
              botClinicaBusca={botClinicaBusca}
              setBotClinicaBusca={setBotClinicaBusca}
              alterarModoDaClinica={alterarModoDaClinica}
              removerMarcacaoDaClinica={removerMarcacaoDaClinica}
              carregarBotProntidao={carregarBotProntidao}
              botProntidao={botProntidao}
              carregarBotConteudo={carregarBotConteudo}
              botConteudo={botConteudo}
              isAdmin={isAdmin}
              botForm={botForm}
              setBotForm={setBotForm}
              botFormErros={botFormErros}
              salvarBotConteudo={salvarBotConteudo}
              carregarBotMetricas={carregarBotMetricas}
              botMetricas={botMetricas}
              botSimPersona={botSimPersona}
              setBotSimPersona={setBotSimPersona}
              botSimMensagem={botSimMensagem}
              setBotSimMensagem={setBotSimMensagem}
              botSimHistorico={botSimHistorico}
              setBotSimHistorico={setBotSimHistorico}
              simularBot={simularBot}
              botSimulacao={botSimulacao}
            />

            {/* Texto do Rodapé */}
            <CartaoTextoRodape
              configEmpresa={configEmpresa}
              setConfigEmpresa={setConfigEmpresa}
            />
          </div>
        )}

        {aba === "usuario" && (
          <AbaMinhaConta
            configUsuario={configUsuario}
            setConfigUsuario={setConfigUsuario}
            previewAssinaturaUsuario={previewAssinaturaUsuario}
            handleUploadAssinaturaUsuario={handleUploadAssinaturaUsuario}
            aplicarPerfilPush={aplicarPerfilPush}
            alternarTipoPushAgenda={alternarTipoPushAgenda}
            alternarTipoPrioridadeAltaPush={alternarTipoPrioridadeAltaPush}
            salvarConfigUsuario={salvarConfigUsuario}
            salvando={salvando}
          />
        )}

        {aba === "observabilidade" && isAdmin && (
          <AbaDesempenho
            janelaLatenciaRuntime={janelaLatenciaRuntime}
            setJanelaLatenciaRuntime={setJanelaLatenciaRuntime}
            carregarLatenciaRuntime={carregarLatenciaRuntime}
            statusLatenciaRuntime={statusLatenciaRuntime}
            erroLatenciaRuntime={erroLatenciaRuntime}
            latenciaRuntime={latenciaRuntime}
            formatarMilissegundos={formatarMilissegundos}
            formatarDataHora={formatarDataHora}
            desempenhoFrontend={desempenhoFrontend}
          />
        )}

        {aba === "usuarios" && (
          <div className="fc-settings-content fc-settings-users grid grid-cols-1 xl:grid-cols-3 gap-6">
            <SecaoFormularioUsuario
              modoEdicaoUsuario={modoEdicaoUsuario}
              usuarioForm={usuarioForm}
              setUsuarioForm={setUsuarioForm}
              papeisSistema={papeisSistema}
              alternarPapelFormulario={alternarPapelFormulario}
              salvarUsuarioSistema={salvarUsuarioSistema}
              salvandoUsuarioSistema={salvandoUsuarioSistema}
              limparFormularioUsuario={limparFormularioUsuario}
            />

            <SecaoUsuariosCadastrados
              carregarUsuariosPermissoes={carregarUsuariosPermissoes}
              carregandoUsuarios={carregandoUsuarios}
              erroUsuarios={erroUsuarios}
              usuariosSistema={usuariosSistema}
              formatarDataHora={formatarDataHora}
              editarUsuario={editarUsuario}
              desativarUsuario={desativarUsuario}
            />

            <SecaoPermissoes
              carregarUsuariosPermissoes={carregarUsuariosPermissoes}
              carregandoPermissoes={carregandoPermissoes}
              salvarPermissoes={salvarPermissoes}
              salvandoPermissoes={salvandoPermissoes}
              erroPermissoes={erroPermissoes}
              matrizPermissoes={matrizPermissoes}
              modulosPermissoes={modulosPermissoes}
              alternarPermissao={alternarPermissao}
            />

            <SecaoAuditoria
              carregarAuditoria={carregarAuditoria}
              carregandoAuditoria={carregandoAuditoria}
              filtroAuditoriaModulo={filtroAuditoriaModulo}
              setFiltroAuditoriaModulo={setFiltroAuditoriaModulo}
              auditoriaModulos={auditoriaModulos}
              filtroAuditoriaAcao={filtroAuditoriaAcao}
              setFiltroAuditoriaAcao={setFiltroAuditoriaAcao}
              auditoriaAcoes={auditoriaAcoes}
              filtroAuditoriaDataInicio={filtroAuditoriaDataInicio}
              setFiltroAuditoriaDataInicio={setFiltroAuditoriaDataInicio}
              filtroAuditoriaDataFim={filtroAuditoriaDataFim}
              setFiltroAuditoriaDataFim={setFiltroAuditoriaDataFim}
              filtroAuditoriaBusca={filtroAuditoriaBusca}
              setFiltroAuditoriaBusca={setFiltroAuditoriaBusca}
              auditoriaTotal={auditoriaTotal}
              erroAuditoria={erroAuditoria}
              auditoriaItens={auditoriaItens}
              auditoriaExpandida={auditoriaExpandida}
              formatarDataHora={formatarDataHora}
              setAuditoriaExpandida={setAuditoriaExpandida}
              renderizarDetalhesAuditoria={renderizarDetalhesAuditoria}
            />
            {isAdmin && <ChavesApiPanel />}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
