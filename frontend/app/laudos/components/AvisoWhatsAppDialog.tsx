"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertCircle, Check, Loader2, MessageCircle, X } from "lucide-react";

import api from "@/lib/axios";
import { formatOperationalDate } from "@/lib/calendar-date";
import {
  chaveDestinoVeterinario,
  getDestinosSelecionaveis,
  getSelecaoInicialAviso,
  type LaudoAvisoWhatsApp,
} from "@/lib/laudo-whatsapp-aviso";

interface Membro {
  partner_id: number;
  nome: string;
  crmv?: string | null;
  papeis: string[];
  chave: string;
  liberado: boolean;
  tem_whatsapp: boolean;
  anterior?: boolean;
}

interface AvisoWhatsAppDialogProps {
  laudoId: number;
  laudo: LaudoAvisoWhatsApp;
  enviando?: boolean;
  onCancelar: () => void;
  onEnviar: (destinos: string[]) => void;
}

/**
 * Escolhe quem recebe o aviso de laudo disponivel.
 *
 * Abre com quem ainda nao recebeu ja marcado: o caso comum e avisar quem
 * falta, e reenviar para quem ja recebeu passa a ser um ato deliberado - cada
 * clique gera uma mensagem nova no WhatsApp da pessoa.
 */
export default function AvisoWhatsAppDialog({
  laudo,
  laudoId,
  enviando = false,
  onCancelar,
  onEnviar,
}: AvisoWhatsAppDialogProps) {
  const destinos = useMemo(() => getDestinosSelecionaveis(laudo), [laudo]);
  const [selecionados, setSelecionados] = useState<string[]>(() => getSelecaoInicialAviso(destinos));

  const [equipe, setEquipe] = useState<Membro[]>([]);
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [revogando, setRevogando] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    api.get<Membro[]>(`/laudos/${laudoId}/portal/equipe`, { signal })
      .then(({ data }) => { if (!signal.aborted) setEquipe(data); })
      .catch(() => { if (!signal.aborted) setErro("Não foi possível consultar a equipe. Reabra para tentar novamente."); })
      .finally(() => { if (!signal.aborted) setCarregando(false); });
    return () => controller.abort();
  }, [laudoId]);

  async function revogar(vet: Membro) {
    if (!window.confirm(`Revogar o acesso de ${vet.nome} a este laudo?`)) return;
    setRevogando(true);
    try {
      await api.post(`/laudos/${laudoId}/portal/veterinarios/${vet.partner_id}/revogar`);
      setSelecionados(ids => ids.filter(id => id !== vet.chave));
      setEquipe(lista => lista.filter(m => m !== vet || !m.anterior)
        .map(m => m === vet ? { ...m, liberado: false, chave: m.chave.replace(/:avisar$/, ":liberar") } : m));
      setErro("");
    } catch {
      setErro("Não foi possível revogar o acesso. Reabra para verificar.");
    } finally {
      setRevogando(false);
    }
  }

  const adicionais = equipe.filter(vet =>
    !destinos.some(d => d.id === chaveDestinoVeterinario(vet.partner_id))
  );
  const liberar = adicionais.some(vet => !vet.liberado && selecionados.includes(vet.chave));
  const ocupado = enviando || revogando;

  const alternar = (id: string) => {
    setSelecionados((atual) =>
      atual.includes(id) ? atual.filter((item) => item !== id) : [...atual, id]
    );
  };

  return (
    <div
      className="fc-appointment-submodal-backdrop fixed inset-0 z-[70] flex items-center justify-center p-4"
      onClick={ocupado ? undefined : onCancelar}
    >
      <div
        className="fc-appointment-submodal w-full max-w-md"
        role="dialog"
        aria-modal="true"
        aria-labelledby="fc-aviso-whatsapp-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="fc-appointment-submodal-header flex items-center justify-between px-5 py-4">
          <h3 id="fc-aviso-whatsapp-title" className="flex items-center gap-2 text-lg font-semibold pr-8">
            <MessageCircle className="h-5 w-5" />
            Avisar por WhatsApp
          </h3>
          <button
            type="button"
            onClick={onCancelar}
            disabled={revogando}
            className="fc-appointment-submodal-close"
            aria-label="Fechar"
            title="Fechar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="fc-appointment-submodal-body max-h-[60vh] overflow-y-auto space-y-3 px-5 py-4">
          <p className="text-sm text-gray-600">
            Quem recebe o aviso de laudo disponível? Confira os destinatários marcados antes de enviar.
          </p>
          <ul className="space-y-2">
            {destinos.map((destino) => {
              const ultimo = destino.ultimoEnvio;
              const membro = equipe.find(v => chaveDestinoVeterinario(v.partner_id) === destino.id);
              const jaEnviado = ultimo?.status === "enviado";
              return (
                <li key={destino.id}>
                  <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-gray-200 px-3 py-2 hover:bg-gray-50">
                    <input
                      type="checkbox"
                      className="mt-1"
                      checked={selecionados.includes(destino.id)}
                      onChange={() => alternar(destino.id)}
                      disabled={ocupado}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium text-gray-900">{destino.nome}</span>
                      <span className="block text-xs text-gray-500">
                        {destino.tipo === "clinica" ? "Clínica parceira" : membro?.papeis.join(" e ") || "Veterinário parceiro"}
                      </span>
                      {jaEnviado && (
                        <span className="mt-1 flex items-center gap-1 text-xs text-teal-700">
                          <Check className="h-3 w-3" />
                          Já avisado
                          {ultimo?.em ? ` em ${formatOperationalDate(ultimo.em)}` : ""}
                        </span>
                      )}
                      {ultimo?.status === "falhou" && (
                        <span className="mt-1 flex items-start gap-1 text-xs text-rose-700">
                          <AlertCircle className="mt-0.5 h-3 w-3 shrink-0" />
                          <span className="min-w-0">
                            Último envio falhou{ultimo.erro ? `: ${ultimo.erro}` : "."}
                          </span>
                        </span>
                      )}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
          {enviando && <p role="status" className="text-sm text-gray-600">
            Você pode fechar esta janela: o envio continua e o resultado aparece na página.
          </p>}
          {carregando && <p className="text-sm">Consultando equipe…</p>}
          {erro && <p role="alert" className="text-sm text-red-700">{erro}</p>}
          {adicionais.length > 0 && <fieldset className="space-y-2">
            <legend className="font-semibold">Equipe cirúrgica</legend>
            <p className="text-xs">Marcar um profissional sem acesso também libera este laudo no portal. O acesso permanece mesmo se o aviso falhar.</p>
            {adicionais.map(vet => {
              const status = laudo.whatsapp_envios?.[chaveDestinoVeterinario(vet.partner_id)]?.status;
              return <div key={vet.chave} className="rounded-lg border p-3 text-sm">
                <label className="flex items-start gap-3">
                  {!vet.anterior && <input type="checkbox" className="mt-1"
                    checked={selecionados.includes(vet.chave)}
                    disabled={ocupado || !vet.tem_whatsapp}
                    onChange={() => alternar(vet.chave)} />}
                  <span>{vet.nome}{vet.crmv && " · " + vet.crmv}
                    <span className="block text-xs">{vet.anterior ? "Equipe anterior" : vet.papeis.join(" e ")}
                      {vet.liberado ? " · Com acesso" : " · Sem acesso"}
                      {!vet.tem_whatsapp && !vet.anterior && " · Sem WhatsApp"}
                      {status === "enviado" && " · Já avisado"}
                      {status === "falhou" && " · Aviso falhou"}
                    </span>
                  </span>
                </label>
                {vet.liberado && <button type="button" disabled={ocupado}
                  className="mt-1 text-xs text-red-700" onClick={() => revogar(vet)}>Revogar acesso</button>}
              </div>;
            })}
          </fieldset>}
        </div>

        <div className="fc-appointment-submodal-footer flex items-center justify-end gap-3 px-5 py-4">
          <button
            type="button"
            onClick={onCancelar}
            disabled={revogando}
            className="fc-appointment-button-secondary"
          >
            {enviando ? "Fechar" : "Cancelar"}
          </button>
          <button
            type="button"
            onClick={() => onEnviar(selecionados)}
            disabled={carregando || ocupado || selecionados.length === 0}
            className="fc-appointment-button-primary flex items-center gap-2"
          >
            {enviando ? <Loader2 className="h-4 w-4 animate-spin" /> : <MessageCircle className="h-4 w-4" />}
            {enviando ? "Enviando..." : `${liberar ? "Liberar e enviar" : "Enviar"} (${selecionados.length})`}
          </button>
        </div>
      </div>
    </div>
  );
}
