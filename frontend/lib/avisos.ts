import { toast } from "sonner";

// Erros e alertas ficam mais tempo na tela: antes o alert() esperava o OK.
const DURACAO_SUCESSO_MS = 4000;
const DURACAO_ATENCAO_MS = 8000;
const DURACAO_ERRO_MS = 10000;

/** Avisos que nao travam a tela. Exigem o <AvisosToaster /> montado (DashboardShell). */
export const avisar = {
  sucesso: (mensagem: string) => toast.success(mensagem, { duration: DURACAO_SUCESSO_MS }),
  atencao: (mensagem: string) => toast.warning(mensagem, { duration: DURACAO_ATENCAO_MS }),
  erro: (mensagem: string) => toast.error(mensagem, { duration: DURACAO_ERRO_MS }),
};
