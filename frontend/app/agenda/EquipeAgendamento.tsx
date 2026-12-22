"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import api from "@/lib/axios";
import EquipeCirurgica from "../atendimento/components/EquipeCirurgica";

type Registro = {
  agendamento_id: number;
  inicio: string;
  clinica_id: number | null;
  cirurgiao_id: number | null;
  anestesista_id: number | null;
  versao: number;
};

type Props = { id: number; paciente?: string | null };

function Editor({ id, paciente, fechar }: Props & { fechar: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [dados, definir] = useState<Registro | null>(null);
  const [erro, avisar] = useState("");
  const [salvando, salvarEmCurso] = useState(false);
  const url = `/agenda/${id}/equipe`;

  useEffect(() => {
    const modal = dialog.current!;
    modal.showModal();
    const controller = new AbortController();
    const { signal } = controller;
    api.get<Registro>(url, { signal }).then(({ data }) => {
      if (data.agendamento_id !== id) throw new Error();
      if (!signal.aborted) definir(data);
    }).catch(() => {
      if (!signal.aborted) avisar("Não foi possível carregar a equipe deste agendamento.");
    });
    return () => { controller.abort(); modal.close(); };
  }, [id, url]);

  async function salvar() {
    if (!dados || salvando) return;
    salvarEmCurso(true);
    avisar("");
    try {
      const { cirurgiao_id, anestesista_id, versao } = dados;
      await api.put(url, { cirurgiao_id, anestesista_id, versao });
      fechar();
    } catch (e) {
      const msg = (e as { response?: { data?: { detail?: unknown } } }).response?.data?.detail;
      avisar(typeof msg === "string" ? msg : "Não foi possível salvar. Confira os dados e tente novamente.");
      salvarEmCurso(false);
    }
  }

  return createPortal(
    <dialog ref={dialog} aria-labelledby="titulo-equipe" className="m-auto max-h-[90dvh] w-[95vw] max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 text-slate-900 shadow-xl backdrop:bg-slate-900/50"
      onCancel={e => { e.preventDefault(); if (!salvando) fechar(); }}>
      <h2 id="titulo-equipe" className="text-lg font-semibold">Agendamento #{id}{paciente && " · " + paciente}</h2>
      {dados && <>
        <p className="mb-4 text-sm text-slate-600">{new Date(dados.inicio).toLocaleString("pt-BR", {
          timeZone: "America/Fortaleza", dateStyle: "short", timeStyle: "short",
        })}</p>
        <fieldset disabled={salvando}>
          <EquipeCirurgica clinica={String(dados.clinica_id ?? "")} equipe={dados}
            alterar={(campo, valor) => definir(atual => atual && ({ ...atual, [campo]: valor }))}/>
        </fieldset>
      </>}
      {!dados && !erro && <p role="status">Carregando equipe…</p>}
      {erro && <p className="mt-3 text-sm text-red-700" role="alert">{erro}</p>}
      <div className="mt-5 flex justify-end gap-3">
        <button type="button" onClick={fechar} disabled={salvando}>Cancelar</button>
        <button type="button" className="rounded-lg bg-blue-700 px-4 py-2 text-white disabled:opacity-50"
          onClick={salvar} disabled={!dados || salvando}>{salvando ? "Salvando…" : "Salvar equipe"}</button>
      </div>
    </dialog>, document.body
  );
}

export default function EquipeAgendamento({ id, paciente }: Props) {
  const [aberto, abrir] = useState(false);
  return <>
    <button type="button" className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-sm font-medium text-blue-700 hover:bg-blue-100"
      onClick={e => { e.stopPropagation(); abrir(true); }}>Equipe cirúrgica</button>
    {aberto && <Editor key={id} id={id} paciente={paciente} fechar={() => abrir(false)}/>}
  </>;
}
