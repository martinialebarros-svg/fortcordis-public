"use client";

import { useEffect, useState } from "react";
import api from "@/lib/axios";
import type { PortalPartnerProfile as Vet } from "@/lib/portal-api";

const base = "/portal/parceiros/veterinarios";
const papeis = { cirurgiao_id: "Cirurgião", anestesista_id: "Anestesista" };
type Papel = keyof typeof papeis;
type Props = {
  clinica: string;
  equipe: Partial<Record<Papel, number | null>>;
  alterar: (campo: Papel, id: number | null) => void;
};
const campos = {
  nome_exibicao: "Nome completo", crmv: "CRMV com UF", whatsapp: "WhatsApp",
  email_login: "E-mail", cidade_base: "Cidade", estado_base: "UF da cidade",
};
const estilo = "w-full rounded-lg border border-slate-300 bg-white p-2 text-sm";
const nome = (vet: Vet) => [vet.nome_exibicao, vet.crmv].filter(Boolean).join(" · ");

function Seletor({ campo, clinica, equipe, alterar }: Props & { campo: Papel }) {
  const id = equipe[campo];
  const titulo = papeis[campo];
  const [busca, buscar] = useState("");
  const [aberto, abrir] = useState(false);
  const [novo, cadastrar] = useState(false);
  const [lista, listar] = useState<Vet[]>([]);
  const [erro, avisar] = useState("");
  const [ocupado, aguardar] = useState(false);
  const [carregando, carregar] = useState(false);

  useEffect(() => {
    if (!id && !aberto) return;
    const controller = new AbortController();
    const { signal } = controller;
    carregar(true);
    avisar("");
    const timer = setTimeout(async () => {
      try {
        const params = id ? { parceiro_id: id } : { q: busca.trim(), clinica_id: clinica || undefined };
        const { data } = await api.get(base + "/opcoes", { params, signal });
        if (!signal.aborted) listar(data.items);
      } catch {
        if (!signal.aborted) avisar("Falha ao consultar parceiros. Tente novamente.");
      } finally {
        if (!signal.aborted) carregar(false);
      }
    }, id ? 0 : 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [aberto, busca, clinica, id]);

  function escolher(vet: Vet | null) {
    listar(vet ? [vet] : []);
    alterar(campo, vet?.id ?? null);
    buscar("");
    abrir(false);
    cadastrar(false);
    avisar("");
  }

  async function criar(container: HTMLDivElement) {
    const dados: Record<string, string> = {};
    for (const input of Array.from(container.querySelectorAll<HTMLInputElement>("input[type=text],input[type=email]"))) {
      input.value = input.value.trim();
      if (!input.reportValidity()) return;
      dados[input.name] = input.value;
    }
    const vincular = container.querySelector<HTMLInputElement>("input[type=checkbox]")?.checked;
    aguardar(true);
    avisar("");
    try {
      const { data } = await api.post<Vet>(base + "/cadastro-rapido", {
        ...dados, tipo: "veterinario",
        clinicas_vinculadas: vincular && clinica ? [{ clinica_id: Number(clinica), receber_todos_laudos: false }] : [],
      });
      escolher(data);
    } catch (error: unknown) {
      const detalhe = (error as { response?: { data?: { detail?: unknown } } })?.response?.data?.detail;
      avisar(typeof detalhe === "string" ? detalhe : "Não foi possível cadastrar. Confira os dados.");
    } finally {
      aguardar(false);
    }
  }

  const atual = lista.find(v => v.id === id);
  return <div className="space-y-2 text-sm">
    <strong>{titulo}</strong>
    {id ? <div className="flex justify-between gap-2">
      <span>{atual ? nome(atual) : carregando ? "Consultando…" : "Parceiro #" + id + " indisponível"}</span>
      <button type="button" className="text-red-700" onClick={() => escolher(null)}>Remover</button>
    </div> : novo ? <div className="space-y-2">
      {Object.entries(campos).map(([key, label]) => <label className="block" key={key}>{label}
        <input type={key === "email_login" ? "email" : "text"} name={key} className={estilo}
          required disabled={ocupado} minLength={key === "whatsapp" ? 8 : 2}
          maxLength={key === "estado_base" ? 2 : 120} />
      </label>)}
      {clinica && <label className="block"><input type="checkbox" disabled={ocupado}/> Atende nesta clínica</label>}
      <button type="button" disabled={ocupado} className="mr-4 text-blue-700"
        onClick={e => criar(e.currentTarget.parentElement as HTMLDivElement)}>Cadastrar e selecionar</button>
      <button type="button" disabled={ocupado} onClick={() => { cadastrar(false); avisar(""); }}>Cancelar</button>
    </div> : <>
      <input className={estilo} aria-label={titulo} placeholder="Buscar por nome ou CRMV" maxLength={120}
        value={busca} onFocus={() => abrir(true)} onChange={e => { buscar(e.target.value); abrir(true); listar([]); }}/>
      {aberto && <div className="max-h-44 overflow-auto">
        {carregando ? "Consultando…" : lista.map(v => <button type="button" key={v.id}
          className="block w-full p-2 text-left hover:bg-blue-50" onClick={() => escolher(v)}>
          {nome(v)}{v.clinicas_vinculadas?.some(c => String(c.clinica_id) === clinica) && " · Nesta clínica"}
        </button>)}
        {!carregando && !erro && !lista.length && "Nenhum parceiro encontrado"}
      </div>}
      <button type="button" className="text-blue-700" onClick={() => { abrir(false); cadastrar(true); avisar(""); }}>+ Cadastrar {titulo.toLowerCase()}</button>
      {aberto && <button type="button" className="ml-4" onClick={() => abrir(false)}>Fechar</button>}
    </>}
    {erro && <p role="alert" className="text-red-700">{erro}</p>}
  </div>;
}

export default function EquipeCirurgica(props: Props) {
  return <section className="space-y-3 rounded-xl border bg-white p-4">
    <h3 className="font-semibold">Equipe cirúrgica (opcional)</h3>
    <p className="text-sm text-slate-600">A equipe vale só para este agendamento. Salvar não envia laudos nem altera outros agendamentos.</p>
    <div className="grid gap-4 md:grid-cols-2">
      <Seletor {...props} campo="cirurgiao_id"/>
      <Seletor {...props} campo="anestesista_id"/>
    </div>
  </section>;
}
