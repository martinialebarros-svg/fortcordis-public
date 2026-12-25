"use client";

// Seção Serviço da janela de novo agendamento: serviço, preferências e exceção administrativa.
// Antes ficava dentro de NovoAgendamentoModal.tsx; o texto do bloco e o mesmo.

import AgendaPreferenciasCampos from "@/components/agenda/AgendaPreferenciasCampos";
import type { FiltrosPreferenciaAgenda } from "@/lib/agenda-preferencias";

import type { AssistenteDecisao, FormDataAgenda } from "./tipos";
import type { Dispatch, SetStateAction } from "react";

type SecaoServicoProps = {
  formData: FormDataAgenda;
  handleServicoChange: (servicoId: string) => void;
  servicos: any[];
  filtrosPreferencia: FiltrosPreferenciaAgenda;
  referenciaPreferencia: string;
  alterarPreferencia: (filtros: FiltrosPreferenciaAgenda) => void;
  loading: boolean;
  isEditando: boolean;
  isAdmin: boolean;
  decisaoAssistente: AssistenteDecisao;
  abrirExcecaoAdmin: () => void;
  motivoSemOpcao: string;
  setMotivoSemOpcao: Dispatch<SetStateAction<string>>;
  excecaoConcedida: boolean;
  concederExcecaoAdmin: () => void;
  registrandoEncerramento: boolean;
  revogarExcecaoAdmin: () => void;
  registrarDesfechoSemAgendamento: (tipo: "solicitacao_excecao" | "encerramento_sem_agendamento") => Promise<void>;
};

export default function SecaoServico({
  formData,
  handleServicoChange,
  servicos,
  filtrosPreferencia,
  referenciaPreferencia,
  alterarPreferencia,
  loading,
  isEditando,
  isAdmin,
  decisaoAssistente,
  abrirExcecaoAdmin,
  motivoSemOpcao,
  setMotivoSemOpcao,
  excecaoConcedida,
  concederExcecaoAdmin,
  registrandoEncerramento,
  revogarExcecaoAdmin,
  registrarDesfechoSemAgendamento,
}: SecaoServicoProps) {
  return (
    <>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Serviço
        </label>
        <select
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          value={formData.servico_id}
          onChange={(e) => handleServicoChange(e.target.value)}
        >
          <option value="">Selecione...</option>
          {servicos.map((s) => (
            <option key={s.id} value={s.id.toString()}>
              {s.nome}
            </option>
          ))}
        </select>
        {formData.servico_id && (
          <p className="mt-1 text-xs text-gray-500">
            Duração estimada: {
              (() => {
                const servicoSelecionado = servicos.find((s) => s.id?.toString() === formData.servico_id);
                const duracaoMinutos = Number.parseInt(`${servicoSelecionado?.duracao_minutos ?? ""}`, 10);
                return Number.isFinite(duracaoMinutos) && duracaoMinutos > 0 ? `${duracaoMinutos} min` : "30 min";
              })()
            }
          </p>
        )}
      </div>

      <AgendaPreferenciasCampos
        value={filtrosPreferencia}
        referencia={referenciaPreferencia}
        onChange={alterarPreferencia}
        disabled={loading}
      />

      {!isEditando && isAdmin && decisaoAssistente !== "sem_opcao" && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-3 space-y-2">
          <p className="text-sm font-medium text-amber-900">Exceção administrativa</p>
          <p className="text-xs text-amber-900">
            Como admin, você pode escolher um horário manual com motivo e confirmação,
            sem gerar ou recusar ofertas do assistente.
          </p>
          <button
            type="button"
            onClick={abrirExcecaoAdmin}
            disabled={loading}
            className="px-3 py-2 rounded-md bg-amber-600 text-white text-sm hover:bg-amber-700 disabled:opacity-60"
          >
            Usar horário manual como admin
          </button>
        </div>
      )}

      {!isEditando && decisaoAssistente === "sem_opcao" && (
        <div className="rounded-md border border-amber-300 bg-white px-3 py-2 space-y-2">
          <div className="text-xs font-medium text-amber-800">
            {isAdmin ? "Exceção administrativa de horário" : "Nenhuma oferta panoramica atendeu. Registre o motivo para concluir o desfecho."}
          </div>
          {isAdmin && (
            <p className="text-xs text-amber-900">
              Informe o motivo e confirme para escolher data/hora sem percorrer as ofertas.
              A exceção permite ultrapassar as regras de saída de casa, deslocamento e margem segura
              neste agendamento e fica registrada na auditoria. Horários ocupados continuam bloqueados.
            </p>
          )}
          <textarea
            aria-label={isAdmin ? "Motivo da exceção administrativa" : "Motivo da recusa das ofertas"}
            rows={2}
            value={motivoSemOpcao}
            onChange={(e) => setMotivoSemOpcao(e.target.value)}
            placeholder="Ex.: cliente so pode no turno da manha por urgencia clinica."
            className="w-full px-2 py-1 border border-amber-200 rounded-md text-xs focus:ring-2 focus:ring-amber-500"
          />
          <div className="flex flex-wrap gap-2">
            {isAdmin ? (
              <>
                {!excecaoConcedida ? (
                  <button
                    type="button"
                    onClick={concederExcecaoAdmin}
                    disabled={registrandoEncerramento}
                    className="px-3 py-1.5 rounded-md bg-amber-600 text-white text-xs hover:bg-amber-700 disabled:opacity-60"
                  >
                    Conceder excecao e liberar horario manual
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={revogarExcecaoAdmin}
                    disabled={registrandoEncerramento}
                    className="px-3 py-1.5 rounded-md border border-amber-300 text-amber-700 text-xs hover:bg-amber-50 disabled:opacity-60"
                  >
                    Revogar excecao
                  </button>
                )}
              </>
            ) : (
              <button
                type="button"
                onClick={() => void registrarDesfechoSemAgendamento("solicitacao_excecao")}
                disabled={registrandoEncerramento}
                className="px-3 py-1.5 rounded-md bg-amber-600 text-white text-xs hover:bg-amber-700 disabled:opacity-60"
              >
                {registrandoEncerramento
                  ? "Registrando..."
                  : "Solicitar excecao ao admin e encerrar"}
              </button>
            )}
            <button
              type="button"
              onClick={() => void registrarDesfechoSemAgendamento("encerramento_sem_agendamento")}
              disabled={registrandoEncerramento}
              className="px-3 py-1.5 rounded-md border border-gray-300 text-gray-700 text-xs hover:bg-gray-50 disabled:opacity-60"
            >
              Encerrar sem agendamento
            </button>
          </div>
          {isAdmin && excecaoConcedida && (
            <div className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-xs text-emerald-800">
              Excecao concedida por admin. Data/hora manual liberadas para concluir o agendamento.
            </div>
          )}
        </div>
      )}
    </>
  );
}
