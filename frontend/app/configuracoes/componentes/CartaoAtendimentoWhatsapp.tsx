"use client";

// Aba Empresa: cartão Atendimento automático WhatsApp.
// Antes ficava dentro de app/configuracoes/page.tsx; o texto do bloco e o mesmo.


import { Save } from "lucide-react";
import type { ConfiguracoesSistema } from "../tipos";
import type { Dispatch, SetStateAction } from "react";

type CartaoAtendimentoWhatsappProps = {
  configEmpresa: ConfiguracoesSistema;
  isAdmin: boolean;
  setConfigEmpresa: Dispatch<SetStateAction<ConfiguracoesSistema>>;
  salvarConfigEmpresa: () => Promise<void>;
  salvando: boolean;
};

export default function CartaoAtendimentoWhatsapp({ configEmpresa, isAdmin, setConfigEmpresa, salvarConfigEmpresa, salvando }: CartaoAtendimentoWhatsappProps) {
  return (
    <>
      <div className="fc-settings-card">
        <h2 className="text-lg font-semibold mb-2">Atendimento automático (WhatsApp)</h2>
        <p className="text-sm text-gray-500 mb-4">
          Controla o copiloto da Central de WhatsApp. Em modo sugerir, as respostas ficam
          como rascunho e só chegam ao contato depois da revisão de um atendente.
        </p>
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="whatsapp_bot_atendimento_habilitado"
            checked={configEmpresa.whatsapp_bot_atendimento_habilitado}
            disabled={!isAdmin}
            onChange={(e) => setConfigEmpresa({ ...configEmpresa, whatsapp_bot_atendimento_habilitado: e.target.checked })}
            className="w-4 h-4 text-teal-600 disabled:opacity-50"
          />
          <label htmlFor="whatsapp_bot_atendimento_habilitado" className="text-sm text-gray-700">
            Ativar copiloto de atendimento
          </label>
        </div>
        <label className="mt-4 block text-sm text-gray-700">
          <span className="mb-1 block font-medium">Modo padrão</span>
          <select
            value={configEmpresa.whatsapp_bot_modo}
            disabled={!isAdmin}
            onChange={(e) => setConfigEmpresa({ ...configEmpresa, whatsapp_bot_modo: e.target.value as "off" | "suggest" | "auto" })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white disabled:opacity-50"
          >
            <option value="off">Desligado</option>
            <option value="suggest">Sugerir rascunho para revisão</option>
            <option value="auto" disabled>Automático (aguarda rollout)</option>
          </select>
        </label>
        <p className="mt-3 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded px-3 py-2">
          O modo automático permanece bloqueado até a fase de observação em stage. Use “Sugerir” durante a validação.
        </p>
        {!isAdmin ? (
          <p className="mt-3 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded px-3 py-2">
            Somente administradores podem alterar o controle institucional.
          </p>
        ) : (
          <button type="button" onClick={salvarConfigEmpresa} disabled={salvando}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 disabled:opacity-50">
            <Save className="w-4 h-4" /> {salvando ? "Salvando..." : "Salvar atendimento automático"}
          </button>
        )}
      </div>
    </>
  );
}
