"use client";

import { useId, type ReactNode } from "react";
import {
  type Apresentacao, type Posologia, unidades, normalizarDecimal, numeroOpcional,
} from "./presets-clinicos";

export const campo = "w-full min-w-0 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-800 disabled:opacity-50";
export const botao = "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50";
export const botaoPrimario = "rounded-lg bg-teal-700 px-3 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50";

export function Campos({ children }: { children: ReactNode }) {
  return <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{children}</div>;
}

export function Campo({
  label, valor, set, tipo = "text", minimo, maximo, desabilitado, opcoes,
}: {
  label: string; valor: string | number | null | undefined; set: (v: string) => void;
  tipo?: "text" | "number" | "date" | "textarea" | "decimal"; minimo?: number; maximo?: number;
  desabilitado?: boolean; opcoes?: string[];
}) {
  const id = useId();
  return <label className="grid content-start gap-1 text-sm">
    <span>{label}</span>
    {tipo === "textarea"
      ? <textarea rows={2} className={campo} value={valor ?? ""} onChange={(e) => set(e.target.value)} disabled={desabilitado} />
      : <input className={campo} value={valor ?? ""} type={tipo === "decimal" ? "text" : tipo}
          inputMode={tipo === "decimal" ? "decimal" : undefined} min={minimo} max={maximo}
          list={opcoes ? id : undefined} onChange={(e) => set(e.target.value)} disabled={desabilitado} />}
    {opcoes ? <datalist id={id}>{opcoes.map((nome) => <option key={nome} value={nome} />)}</datalist> : null}
  </label>;
}

export function Check({
  label, valor, set, disabled,
}: { label: string; valor: boolean; set: (v: boolean) => void; disabled?: boolean }) {
  return <label className="flex items-start gap-2 text-sm">
    <input className="mt-0.5 h-4 w-4 accent-teal-700" type="checkbox" checked={valor} disabled={disabled}
      onChange={(e) => set(e.target.checked)} />
    {label}
  </label>;
}

export function ApresentacaoSelect({ apresentacoes, valor, set }: {
  apresentacoes: Apresentacao[]; valor: string | null | undefined; set: (v: string | null) => void;
}) {
  return <label className="grid gap-1 text-sm">Apresentação
    <select className={campo} value={valor || ""} onChange={(e) => set(e.target.value || null)}>
      <option value="">Selecionar</option>
      {apresentacoes.map((a) => <option key={a.nome} value={a.nome}>{a.nome}</option>)}
    </select>
  </label>;
}

export function EditorPosologia({ pos, set, podeEditarFaixas, apresentacoes }: {
  pos: Posologia; set: (p: Posologia) => void; podeEditarFaixas?: boolean; apresentacoes: Apresentacao[];
}) {
  function editar<K extends keyof Posologia>(campo: K, valor: Posologia[K]) {
    set({ ...pos, [campo]: valor });
  }
  return <div className="space-y-3">
    <Campos>
      <label className="grid gap-1 text-sm">Unidade de dose
        <select className={campo} value={pos.unidade} disabled={!podeEditarFaixas && pos.faixas.length > 0}
          onChange={(e) => editar("unidade", e.target.value as Posologia["unidade"])}>
          {unidades.map((unidade) => <option key={unidade}>{unidade}</option>)}
        </select>
      </label>
      {!pos.faixas.length ? <Campo label="Dose de referência" valor={pos.dose} tipo="decimal" set={(v) => editar("dose", normalizarDecimal(v) || null)} /> : null}
      <Campo label="Via" valor={pos.via} set={(v) => editar("via", v)} />
      <Campo label="Intervalo (horas)" valor={pos.intervalo_horas || ""} tipo="number" minimo={1} maximo={8760}
        set={(v) => editar("intervalo_horas", Number(v))} />
      <Campo label="Duração por ciclo (dias)" valor={pos.duracao_dias} tipo="number" minimo={1}
        set={(v) => editar("duracao_dias", numeroOpcional(v))} />
      <Campo label="Doses por ciclo" valor={pos.quantidade_doses} tipo="number" minimo={1}
        set={(v) => editar("quantidade_doses", numeroOpcional(v))} />
      <Campo label="Início em relação ao evento (dias)" valor={pos.dias_do_evento} tipo="number"
        set={(v) => editar("dias_do_evento", numeroOpcional(v))} />
      <Campo label="Número de ciclos" valor={pos.ciclos} tipo="number" minimo={1}
        set={(v) => editar("ciclos", Number(v))} />
      {pos.ciclos > 1 ? <Campo label="Intervalo entre inícios de ciclos (dias)" valor={pos.intervalo_ciclos_dias} tipo="number"
        minimo={1} set={(v) => editar("intervalo_ciclos_dias", numeroOpcional(v))} /> : null}
    </Campos>
    <Check label="Uso contínuo" valor={pos.continuo} set={(v) => editar("continuo", v)} />
    {podeEditarFaixas && pos.faixas.length ? (
      <p className="text-sm text-slate-600">Para cadastrar um peso exato, informe o mesmo valor nos dois limites.</p>
    ) : null}
    {pos.faixas.map((faixa, i) => podeEditarFaixas ? (
      <div className="space-y-2 rounded-lg border p-3" key={i}>
        <Campos>
          <Campo label="Acima de (kg)" valor={faixa.acima_kg} tipo="decimal"
            set={(v) => editar("faixas", pos.faixas.map((f, j) => i === j ? { ...f, acima_kg: normalizarDecimal(v) } : f))} />
          <Campo label="Até (kg, inclusive)" valor={faixa.ate_kg} tipo="decimal"
            set={(v) => editar("faixas", pos.faixas.map((f, j) => i === j ? { ...f, ate_kg: normalizarDecimal(v) } : f))} />
          <Campo label="Dose da faixa" valor={faixa.dose} tipo="decimal"
            set={(v) => editar("faixas", pos.faixas.map((f, j) => i === j ? { ...f, dose: normalizarDecimal(v) } : f))} />
          <ApresentacaoSelect apresentacoes={apresentacoes} valor={faixa.apresentacao}
            set={(v) => editar("faixas", pos.faixas.map((f, j) => i === j ? { ...f, apresentacao: v } : f))} />
        </Campos>
        <button type="button" className={botao} onClick={() => editar("faixas", pos.faixas.filter((_, j) => j !== i))}>Remover faixa</button>
      </div>
    ) : (
      <p key={i} className="text-sm">
        {Number(faixa.acima_kg) === Number(faixa.ate_kg)
          ? `${faixa.ate_kg} kg`
          : `Acima de ${faixa.acima_kg} até ${faixa.ate_kg} kg`}
        {": "}{faixa.dose} {pos.unidade} {faixa.apresentacao}
      </p>
    ))}
    {podeEditarFaixas ? <button type="button" className={botao}
      onClick={() => set({ ...pos, dose: null, faixas: [...pos.faixas, { acima_kg: "", ate_kg: "", dose: "", apresentacao: null }] })}>
      Adicionar faixa de peso
    </button> : null}
  </div>;
}
