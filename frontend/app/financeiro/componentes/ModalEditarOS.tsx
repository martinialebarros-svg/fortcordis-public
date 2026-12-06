"use client";

import type { Dispatch, SetStateAction } from "react";
import type { ClinicaOption, OrdemServico, ServicoOption } from "../tipos";

export interface ModalEditarOSProps {
  modalEditarOS: OrdemServico;
  formEditarOS: { clinica_id: string; servico_id: string; tipo_horario: string; desconto: number; observacoes: string; };
  setFormEditarOS: Dispatch<SetStateAction<{ clinica_id: string; servico_id: string; tipo_horario: string; desconto: number; observacoes: string; }>>;
  clinicas: ClinicaOption[];
  servicos: ServicoOption[];
  setModalEditarOS: Dispatch<SetStateAction<OrdemServico | null>>;
  salvarEdicaoOS: () => Promise<void>;
  salvandoOS: boolean;
}

export default function ModalEditarOS({
  modalEditarOS,
  formEditarOS,
  setFormEditarOS,
  clinicas,
  servicos,
  setModalEditarOS,
  salvarEdicaoOS,
  salvandoOS,
}: ModalEditarOSProps) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-40 p-4">
      <div className="bg-white rounded-lg w-full max-w-lg">
        <div className="p-6 border-b">
          <h3 className="text-lg font-semibold text-gray-900">Editar Ordem de Servico</h3>
          <p className="text-sm text-gray-500 mt-1">
            OS #{modalEditarOS.numero_os} - {modalEditarOS.paciente || "Paciente nao informado"}
          </p>
        </div>
    
        <div className="p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {modalEditarOS.origem_atendimento !== "domiciliar" ? (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Clinica</label>
                <select
                  value={formEditarOS.clinica_id}
                  aria-label="Clinica da OS"
                  disabled={Boolean(modalEditarOS.laudo_id) && modalEditarOS.status !== "Cancelado"}
                  onChange={(e) => setFormEditarOS((prev) => ({ ...prev, clinica_id: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-green-500 focus:border-transparent"
                >
                  <option value="">Selecione...</option>
                  {clinicas.map((c) => (
                    <option key={c.id} value={String(c.id)}>
                      {c.nome}
                    </option>
                  ))}
                </select>
                {modalEditarOS.laudo_id && modalEditarOS.status !== "Cancelado" ? (
                  <p className="mt-1 text-xs text-slate-500">A clinica acompanha o laudo. Cancele a OS antes de alterar esse vinculo.</p>
                ) : null}
              </div>
            ) : (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Origem</label>
                <div className="w-full rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
                  Atendimento domiciliar
                </div>
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Servico</label>
              <select
                value={formEditarOS.servico_id}
                onChange={(e) => setFormEditarOS((prev) => ({ ...prev, servico_id: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-green-500 focus:border-transparent"
              >
                <option value="">Selecione...</option>
                {servicos.map((s) => (
                  <option key={s.id} value={String(s.id)}>
                    {s.nome}
                  </option>
                ))}
              </select>
            </div>
          </div>
    
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            {modalEditarOS.origem_atendimento === "domiciliar"
              ? "Ao alterar serviço ou horário, o preço domiciliar cadastrado será aplicado à OS e poderá substituir um ajuste manual de valor."
              : "Ao alterar clínica, serviço ou horário, o preço cadastrado será aplicado à OS e poderá substituir um ajuste manual de valor."}
          </div>
    
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tipo de horario</label>
              <select
                value={formEditarOS.tipo_horario}
                onChange={(e) => setFormEditarOS((prev) => ({ ...prev, tipo_horario: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-green-500 focus:border-transparent"
              >
                <option value="comercial">Comercial</option>
                <option value="plantao">Plantao</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Desconto (R$)</label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={formEditarOS.desconto}
                onChange={(e) =>
                  setFormEditarOS((prev) => ({ ...prev, desconto: Number(e.target.value || 0) }))
                }
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-green-500 focus:border-transparent"
              />
            </div>
          </div>
    
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Observacoes</label>
            <textarea
              rows={3}
              value={formEditarOS.observacoes}
              onChange={(e) => setFormEditarOS((prev) => ({ ...prev, observacoes: e.target.value }))}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-green-500 focus:border-transparent"
            />
          </div>
        </div>
    
        <div className="p-6 border-t flex justify-end gap-3">
          <button
            onClick={() => setModalEditarOS(null)}
            className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg border"
          >
            Cancelar
          </button>
          <button
            onClick={salvarEdicaoOS}
            disabled={salvandoOS}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-60"
          >
            {salvandoOS ? "Salvando..." : "Salvar alteracoes"}
          </button>
        </div>
      </div>
    </div>
  );
}
