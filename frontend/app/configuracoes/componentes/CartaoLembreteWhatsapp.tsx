"use client";

// Aba Empresa: cartão Lembrete automático WhatsApp.
// Antes ficava dentro de app/configuracoes/page.tsx; o texto do bloco e o mesmo.


import type { ConfiguracoesSistema, ClinicaProntidaoWhatsapp } from "../tipos";
import type { Dispatch, SetStateAction } from "react";

type CartaoLembreteWhatsappProps = {
  configEmpresa: ConfiguracoesSistema;
  isAdmin: boolean;
  setConfigEmpresa: Dispatch<SetStateAction<ConfiguracoesSistema>>;
  verificarProntidaoClinicas: () => Promise<void>;
  prontidaoClinicasStatus: "idle" | "loading" | "error";
  prontidaoClinicas: ClinicaProntidaoWhatsapp | null;
};

export default function CartaoLembreteWhatsapp({ configEmpresa, isAdmin, setConfigEmpresa, verificarProntidaoClinicas, prontidaoClinicasStatus, prontidaoClinicas }: CartaoLembreteWhatsappProps) {
  return (
    <>
      <div className="fc-settings-card">
        <h2 className="text-lg font-semibold mb-2">Lembrete automático de consulta (WhatsApp)</h2>
        <p className="text-sm text-gray-500 mb-4">
          Quando ativo, envia automaticamente o lembrete de consulta para a clínica
          parceira, 24h antes do horário agendado — sem precisar clicar manualmente
          na Agenda.
        </p>
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="whatsapp_lembrete_automatico_habilitado"
            checked={configEmpresa.whatsapp_lembrete_automatico_habilitado}
            disabled={!isAdmin}
            onChange={(e) => setConfigEmpresa({ ...configEmpresa, whatsapp_lembrete_automatico_habilitado: e.target.checked })}
            className="w-4 h-4 text-teal-600 disabled:opacity-50"
          />
          <label htmlFor="whatsapp_lembrete_automatico_habilitado" className="text-sm text-gray-700">
            Ativar lembrete automático de consulta
          </label>
        </div>
        {!isAdmin && (
          <p className="mt-3 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded px-3 py-2">
            Somente administradores podem ativar ou desativar o lembrete automático.
          </p>
        )}

        <div className="mt-4 pt-4 border-t border-gray-200">
          <button
            type="button"
            onClick={() => void verificarProntidaoClinicas()}
            disabled={prontidaoClinicasStatus === "loading"}
            className="text-sm text-teal-700 hover:text-teal-800 underline disabled:opacity-50"
          >
            {prontidaoClinicasStatus === "loading"
              ? "Verificando clínicas..."
              : "Verificar números de WhatsApp das clínicas antes de habilitar"}
          </button>

          {prontidaoClinicasStatus === "error" && (
            <p className="mt-2 text-xs text-red-700">Erro ao verificar. Tentar de novo.</p>
          )}

          {prontidaoClinicas && (
            <div className="mt-3">
              <p className="text-sm text-gray-700">
                {prontidaoClinicas.total_prontas} de {prontidaoClinicas.total_clinicas_ativas} clínicas ativas
                prontas para o lembrete automático. Ordenadas por quantidade de agendamentos solicitados nos
                últimos {prontidaoClinicas.janela_dias} dias, da maior para a menor — priorize a revisão pelo topo.
              </p>
              {prontidaoClinicas.clinicas.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {prontidaoClinicas.clinicas.map((clinica) => (
                    <li
                      key={clinica.clinica_id}
                      className={`text-xs rounded px-3 py-2 flex items-center justify-between gap-2 border ${
                        clinica.motivo ? "text-amber-800 bg-amber-50 border-amber-200" : "text-emerald-800 bg-emerald-50 border-emerald-200"
                      }`}
                    >
                      <span>
                        <strong>{clinica.agendamentos_60_dias}</strong> agendamento(s) —{" "}
                        <strong>{clinica.clinica_nome}</strong>
                        {" — "}
                        {clinica.motivo === "sem_numero"
                          ? "sem WhatsApp cadastrado"
                          : clinica.motivo === "numero_invalido"
                            ? `número inválido (${clinica.valor_cadastrado})`
                            : "pronta"}
                      </span>
                      {clinica.motivo && (
                        <a href={`/clinicas/${clinica.clinica_id}`} className="text-teal-700 underline whitespace-nowrap">
                          Corrigir
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
