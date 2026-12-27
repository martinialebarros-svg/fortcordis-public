"use client";

// Novo agendamento: aviso de bloqueio do horário manual pelo assistente.
// Antes ficava dentro de NovoAgendamentoModal.tsx; o texto do bloco e o mesmo.

import type { AssistenteDecisao } from "./tipos";

type AvisoBloqueioManualProps = {
  isEditando: boolean;
  bloqueioManualAssistenteAtivo: boolean;
  decisaoAssistente: AssistenteDecisao;
  isAdmin: boolean;
  excecaoConcedida: boolean;
};

export default function AvisoBloqueioManual({ isEditando, bloqueioManualAssistenteAtivo, decisaoAssistente, isAdmin, excecaoConcedida }: AvisoBloqueioManualProps) {
  return (
    <>
      {!isEditando && bloqueioManualAssistenteAtivo && (
        <div className="rounded-md border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-800">
          {decisaoAssistente !== "sem_opcao" && (
            <span>
              {isAdmin
                ? "Data/hora manuais ficam bloqueadas até você conceder a exceção administrativa acima."
                : "Data/hora manuais ficam bloqueadas enquanto o assistente guiado estiver ativo. Se nenhuma oferta atender, marque a recusa para seguir o fluxo de excecao."}
            </span>
          )}
          {decisaoAssistente === "sem_opcao" && isAdmin && !excecaoConcedida && (
            <span>
              Como admin, registre o motivo e clique em <strong>Conceder excecao</strong> para liberar ajuste manual.
            </span>
          )}
          {decisaoAssistente === "sem_opcao" && !isAdmin && (
            <span>
              Seu perfil nao pode liberar horario manual. Registre o motivo e solicite excecao ao administrador.
            </span>
          )}
        </div>
      )}
    </>
  );
}
