"use client";

// Aba Minha Conta das configurações: dados profissionais, assinatura pessoal e preferências de notificação.
// Antes ficava dentro de app/configuracoes/page.tsx; o texto do bloco e o mesmo.


import { Signature, Save, Upload, Shield } from "lucide-react";
import type { ConfiguracoesUsuario, PerfilPushPreset } from "../tipos";
import {
  TIPOS_PUSH_AGENDA_OPCOES,
  TIPOS_PUSH_FINANCEIRO_OPCOES,
  TIPOS_PUSH_WHATSAPP_OPCOES,
  TIPOS_PUSH_OPCOES,
  PERFIS_PUSH_PRESETS,
  normalizarTiposPushAgenda,
  normalizarTiposPrioridadeAltaPush,
} from "../utilitarios";
import type { ChangeEvent, Dispatch, SetStateAction } from "react";

type AbaMinhaContaProps = {
  configUsuario: ConfiguracoesUsuario;
  setConfigUsuario: Dispatch<SetStateAction<ConfiguracoesUsuario>>;
  previewAssinaturaUsuario: string | null;
  handleUploadAssinaturaUsuario: (e: ChangeEvent<HTMLInputElement>) => Promise<void>;
  aplicarPerfilPush: (preset: PerfilPushPreset) => void;
  alternarTipoPushAgenda: (tipo: string) => void;
  alternarTipoPrioridadeAltaPush: (tipo: string) => void;
  salvarConfigUsuario: () => Promise<void>;
  salvando: boolean;
};

export default function AbaMinhaConta({ configUsuario, setConfigUsuario, previewAssinaturaUsuario, handleUploadAssinaturaUsuario, aplicarPerfilPush, alternarTipoPushAgenda, alternarTipoPrioridadeAltaPush, salvarConfigUsuario, salvando }: AbaMinhaContaProps) {
  return (
    <>
      <div className="fc-settings-content fc-settings-account">
        {/* Dados Profissionais */}
        <div className="fc-settings-card">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Shield className="w-5 h-5 text-teal-600" />
            Dados Profissionais
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                CRMV
              </label>
              <input
                type="text"
                value={configUsuario.crmv ?? ""}
                onChange={(e) => setConfigUsuario({ ...configUsuario, crmv: e.target.value })}
                placeholder="Ex: CE-1234"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500"
              />
              <p className="mt-1 text-xs text-gray-500">
                Será exibido nos laudos emitidos por você
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Especialidade
              </label>
              <input
                type="text"
                value={configUsuario.especialidade ?? ""}
                onChange={(e) => setConfigUsuario({ ...configUsuario, especialidade: e.target.value })}
                placeholder="Ex: Cardiologia Veterinária"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>
        </div>

        {/* Assinatura Pessoal */}
        <div className="fc-settings-card">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Signature className="w-5 h-5 text-teal-600" />
            Minha Assinatura
          </h2>

          <div className="flex items-center gap-6">
            <div className="w-40 h-24 bg-gray-100 rounded-lg flex items-center justify-center border-2 border-dashed border-gray-300 overflow-hidden">
              {previewAssinaturaUsuario ? (
                <img src={previewAssinaturaUsuario} alt="Assinatura" className="w-full h-full object-contain" />
              ) : (
                <span className="text-gray-400 text-sm">Sem assinatura</span>
              )}
            </div>

            <div className="space-y-3">
              <label className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 cursor-pointer">
                <Upload className="w-4 h-4" />
                Upload Assinatura
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleUploadAssinaturaUsuario}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <p className="mt-3 text-sm text-gray-500">
            Esta assinatura será usada nos laudos emitidos por você. Se não houver assinatura pessoal, será usada a assinatura padrão do sistema.
          </p>
        </div>

        {/* Preferências */}
        <div className="fc-settings-card">
          <h2 className="text-lg font-semibold mb-4">Preferências</h2>

          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="notif_email"
                checked={configUsuario.notificacoes_email}
                onChange={(e) => setConfigUsuario({ ...configUsuario, notificacoes_email: e.target.checked })}
                className="w-4 h-4 text-teal-600"
              />
              <label htmlFor="notif_email" className="text-sm text-gray-700">
                Receber notificações por e-mail
              </label>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="notif_push"
                checked={configUsuario.notificacoes_push}
                onChange={(e) => setConfigUsuario({ ...configUsuario, notificacoes_push: e.target.checked })}
                className="w-4 h-4 text-teal-600"
              />
              <label htmlFor="notif_push" className="text-sm text-gray-700">
                Receber notificações push
              </label>
            </div>

            <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-600">
                Perfil rapido de notificacao
              </p>
              <div className="mt-2 grid grid-cols-1 gap-2 md:grid-cols-3">
                {PERFIS_PUSH_PRESETS.map((preset) => {
                  const selecionado =
                    String(configUsuario.notificacoes_push_perfil || "custom").toLowerCase() === preset.perfil;
                  return (
                    <button
                      key={preset.perfil}
                      type="button"
                      onClick={() => aplicarPerfilPush(preset)}
                      disabled={!configUsuario.notificacoes_push}
                      className={`rounded-lg border px-3 py-2 text-left transition ${
                        !configUsuario.notificacoes_push
                          ? "cursor-not-allowed opacity-60"
                          : selecionado
                            ? "border-teal-600 bg-teal-50"
                            : "border-gray-200 bg-white hover:border-teal-300"
                      }`}
                    >
                      <p className="text-sm font-semibold text-gray-800">{preset.titulo}</p>
                      <p className="text-xs text-gray-500">{preset.descricao}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-600">
                Eventos da agenda para push
              </p>
              <div className="mt-2 space-y-2">
                {TIPOS_PUSH_AGENDA_OPCOES.map((opcao) => (
                  <label
                    key={opcao.valor}
                    className={`flex items-start gap-2 rounded-md px-2 py-1 ${
                      configUsuario.notificacoes_push ? "cursor-pointer" : "cursor-not-allowed opacity-60"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={normalizarTiposPushAgenda(configUsuario.notificacoes_push_tipos).includes(opcao.valor)}
                      disabled={!configUsuario.notificacoes_push}
                      onChange={() => alternarTipoPushAgenda(opcao.valor)}
                      className="mt-0.5 h-4 w-4 text-teal-600"
                    />
                    <span>
                      <span className="block text-sm text-gray-800">{opcao.label}</span>
                      <span className="block text-xs text-gray-500">{opcao.descricao}</span>
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-600">
                Eventos do financeiro para push
              </p>
              <div className="mt-2 space-y-2">
                {TIPOS_PUSH_FINANCEIRO_OPCOES.map((opcao) => (
                  <label
                    key={opcao.valor}
                    className={`flex items-start gap-2 rounded-md px-2 py-1 ${
                      configUsuario.notificacoes_push ? "cursor-pointer" : "cursor-not-allowed opacity-60"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={normalizarTiposPushAgenda(configUsuario.notificacoes_push_tipos).includes(opcao.valor)}
                      disabled={!configUsuario.notificacoes_push}
                      onChange={() => alternarTipoPushAgenda(opcao.valor)}
                      className="mt-0.5 h-4 w-4 text-teal-600"
                    />
                    <span>
                      <span className="block text-sm text-gray-800">{opcao.label}</span>
                      <span className="block text-xs text-gray-500">{opcao.descricao}</span>
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-600">
                Eventos do WhatsApp para push
              </p>
              <div className="mt-2 space-y-2">
                {TIPOS_PUSH_WHATSAPP_OPCOES.map((opcao) => (
                  <label
                    key={opcao.valor}
                    className={`flex items-start gap-2 rounded-md px-2 py-1 ${
                      configUsuario.notificacoes_push ? "cursor-pointer" : "cursor-not-allowed opacity-60"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={normalizarTiposPushAgenda(configUsuario.notificacoes_push_tipos).includes(opcao.valor)}
                      disabled={!configUsuario.notificacoes_push}
                      onChange={() => alternarTipoPushAgenda(opcao.valor)}
                      className="mt-0.5 h-4 w-4 text-teal-600"
                    />
                    <span>
                      <span className="block text-sm text-gray-800">{opcao.label}</span>
                      <span className="block text-xs text-gray-500">{opcao.descricao}</span>
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-600">
                Prioridade alta (item 1)
              </p>
              <p className="mt-1 text-xs text-gray-500">
                Eventos marcados como alta prioridade usam destaque visual e alerta reforcado.
              </p>
              <div className="mt-2 grid grid-cols-1 gap-2 md:grid-cols-2">
                {TIPOS_PUSH_OPCOES.map((opcao) => (
                  <label
                    key={`prioridade-${opcao.valor}`}
                    className={`flex items-start gap-2 rounded-md px-2 py-1 ${
                      configUsuario.notificacoes_push ? "cursor-pointer" : "cursor-not-allowed opacity-60"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={normalizarTiposPrioridadeAltaPush(
                        configUsuario.notificacoes_push_prioridade_alta_tipos
                      ).includes(opcao.valor)}
                      disabled={!configUsuario.notificacoes_push}
                      onChange={() => alternarTipoPrioridadeAltaPush(opcao.valor)}
                      className="mt-0.5 h-4 w-4 text-amber-600"
                    />
                    <span className="text-sm text-gray-800">{opcao.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-600">
                Automacoes (itens 3, 4 e 6)
              </p>
              <div className="mt-3 space-y-3">
                <label className="flex items-center gap-2 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    checked={configUsuario.notificacoes_push_agrupar}
                    disabled={!configUsuario.notificacoes_push}
                    onChange={(e) =>
                      setConfigUsuario((prev) => ({
                        ...prev,
                        notificacoes_push_agrupar: e.target.checked,
                        notificacoes_push_perfil: "custom",
                      }))
                    }
                    className="h-4 w-4 text-teal-600"
                  />
                  Agrupar notificacoes semelhantes em sequencia (reduz spam)
                </label>

                <label className="flex items-center gap-2 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    checked={configUsuario.notificacoes_push_lembrete_pendencias}
                    disabled={!configUsuario.notificacoes_push}
                    onChange={(e) =>
                      setConfigUsuario((prev) => ({
                        ...prev,
                        notificacoes_push_lembrete_pendencias: e.target.checked,
                        notificacoes_push_perfil: "custom",
                      }))
                    }
                    className="h-4 w-4 text-teal-600"
                  />
                  Enviar lembrete automatico de OS pendente de pagamento
                </label>

                <div className="flex items-center gap-2">
                  <label className="text-sm text-gray-700">Lembrar apos</label>
                  <input
                    type="number"
                    min={1}
                    max={168}
                    disabled={!configUsuario.notificacoes_push || !configUsuario.notificacoes_push_lembrete_pendencias}
                    value={configUsuario.notificacoes_push_lembrete_horas}
                    onChange={(e) =>
                      setConfigUsuario((prev) => ({
                        ...prev,
                        notificacoes_push_lembrete_horas: Number(e.target.value || 6),
                        notificacoes_push_perfil: "custom",
                      }))
                    }
                    className="w-24 rounded-md border border-gray-300 px-2 py-1 text-sm"
                  />
                  <span className="text-sm text-gray-600">hora(s)</span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4">
            <button
              onClick={salvarConfigUsuario}
              disabled={salvando}
              className="flex items-center gap-2 px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {salvando ? "Salvando..." : "Salvar Configurações"}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
