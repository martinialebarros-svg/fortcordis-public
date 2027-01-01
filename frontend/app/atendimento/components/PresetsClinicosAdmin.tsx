"use client";

import { useEffect, useState } from "react";
import api from "@/lib/axios";
import { extractApiErrorMessageSync } from "@/lib/api-error";
import {
  type Apresentacao, type ConfigMedicamento, type DefinicaoPreset, type ItemPreset, type Preset, type Regra,
  grupos, novoItem, novoPreset, normalizarDecimal, numeroOpcional, PRESETS_API,
} from "./presets-clinicos";
import {
  ApresentacaoSelect, botao, botaoPrimario, Campo, campo, Campos, Check, EditorPosologia,
} from "./PresetsClinicosCampos";

type CatalogoItem = { id: number; nome: string; principio_ativo?: string };
const vazio: ConfigMedicamento = { apresentacoes: [], regras: [] };

export function BuscaCatalogo({ valor, set, exame = false }: {
  valor?: number | null; set: (m: CatalogoItem) => void; exame?: boolean;
}) {
  const [busca, setBusca] = useState("");
  const [resultados, setResultados] = useState<CatalogoItem[]>([]);
  const [erro, setErro] = useState("");
  useEffect(() => {
    if (busca.trim().length < 2) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      api.get(exame ? "/atendimentos/exames/catalogo" : "/atendimentos/medicamentos/banco", {
        params: { search: busca.trim(), limit: 20 }, signal: controller.signal,
      }).then(({ data }) => setResultados((exame ? data.exames : data.items).slice(0, 20)))
        .catch((error: unknown) => {
          if (!controller.signal.aborted) setErro(extractApiErrorMessageSync(error, "Falha na busca do catálogo."));
        });
    }, 220);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [busca, exame]);
  return <div className="space-y-1">
    <Campo label={exame ? "Buscar no catálogo de exames" : "Buscar no catálogo de medicamentos"} valor={busca} set={(v) => { setBusca(v); setErro(""); }} />
    {valor ? <p className="text-xs text-slate-600">Vínculo do catálogo #{valor}</p> : null}
    {erro ? <p role="alert">{erro}</p> : null}
    {busca.trim().length >= 2 && resultados.length > 0 ? (
      <ul className="max-h-40 overflow-auto rounded-lg border">
        {resultados.map((m) => <li key={m.id}>
          <button type="button" className="w-full px-2 py-1 text-left text-sm hover:bg-teal-50"
            onClick={() => { set(m); setBusca(""); setResultados([]); }}>{m.nome}{m.principio_ativo && m.principio_ativo !== m.nome ? ` · ${m.principio_ativo}` : ""}</button>
        </li>)}
      </ul>
    ) : null}
  </div>;
}

function ConfigurarMedicamento({ id, config, onSave }: {
  id: number; config: ConfigMedicamento; onSave: (v: ConfigMedicamento) => void;
}) {
  const [rascunho, setRascunho] = useState({ ...vazio, ...config });
  const [estado, setEstado] = useState("");
  const [salvando, setSalvando] = useState(false);

  const editarApresentacao = (i: number, dados: Partial<Apresentacao>) =>
    setRascunho({ ...rascunho, apresentacoes: rascunho.apresentacoes.map((a, j) => j === i ? { ...a, ...dados } : a) });
  const editarRegra = (i: number, dados: Partial<Regra>) =>
    setRascunho({ ...rascunho, regras: rascunho.regras.map((r, j) => j === i ? { ...r, ...dados } : r) });

  async function salvar() {
    setSalvando(true);
    setEstado("");
    try {
      const { data } = await api.put<ConfigMedicamento>(`${PRESETS_API}/medicamentos/${id}`, rascunho);
      setRascunho(data);
      onSave(data);
      setEstado("Configuração do catálogo salva.");
    } catch (error) {
      setEstado(extractApiErrorMessageSync(error, "Não foi possível salvar a configuração."));
    } finally {
      setSalvando(false);
    }
  }

  return <details className="rounded-lg border bg-slate-50 p-3">
    <summary className="cursor-pointer font-medium">Apresentações e regras do catálogo</summary>
    <fieldset disabled={salvando} className="mt-3 space-y-3">
      {rascunho.apresentacoes.map((a, i) => (
        <div className="space-y-2 rounded-lg border bg-white p-3" key={i}>
          <Campos>
            <Campo label="Nome da apresentação" valor={a.nome} set={(v) => editarApresentacao(i, { nome: v })} />
            <label className="grid gap-1 text-sm">Forma farmacêutica
              <select className={campo} value={a.forma} onChange={(e) => editarApresentacao(i, {
                forma: e.target.value as Apresentacao["forma"], concentracao: null, passo: null,
              })}>
                <option value="livre">Manipulação com forma livre</option>
                <option value="capsula">Cápsula manipulada</option>
                <option value="liquido">Líquido</option>
                <option value="comprimido">Comprimido</option>
              </select>
            </label>
            {a.forma === "liquido" || a.forma === "comprimido" ? <>
              <Campo label={a.forma === "liquido" ? "Concentração (mg/mL)" : "Concentração (mg/comprimido)"}
                valor={a.concentracao} tipo="decimal" set={(v) => editarApresentacao(i, { concentracao: normalizarDecimal(v) || null })} />
              <Campo label={a.forma === "liquido" ? "Incremento de volume (mL)" : "Fração permitida (ex.: 0,5)"}
                valor={a.passo} tipo="decimal" set={(v) => editarApresentacao(i, { passo: normalizarDecimal(v) || null })} />
            </> : null}
            <Campo label="Fonte da apresentação" valor={a.fonte} set={(v) => editarApresentacao(i, { fonte: v })} />
          </Campos>
          <button type="button" className={botao} onClick={() => setRascunho({
            ...rascunho, apresentacoes: rascunho.apresentacoes.filter((_, j) => i !== j),
          })}>Remover apresentação</button>
        </div>
      ))}
      <button type="button" className={botao} onClick={() => setRascunho({
        ...rascunho, apresentacoes: [...rascunho.apresentacoes, { nome: "", forma: "livre", concentracao: null, passo: null, fonte: "" }],
      })}>Adicionar apresentação</button>
      {rascunho.regras.map((regra, i) => (
        <div className="space-y-2 rounded-lg border bg-white p-3" key={i}>
          <Campos>
            <Campo label="Aviso clínico" valor={regra.aviso} set={(v) => editarRegra(i, { aviso: v })} />
            <Campo label="Espécie da regra" valor={regra.especie} set={(v) => editarRegra(i, { especie: v || null })} />
            <Campo label="Indicação da regra" valor={regra.indicacao} set={(v) => editarRegra(i, { indicacao: v || null })} />
            {(["peso_min", "peso_max", "mg_min", "mg_max"] as const).map((nome, j) => <Campo key={nome}
              label={["Peso mínimo (kg)", "Peso máximo (kg)", "Dose mínima (mg)", "Dose máxima (mg)"][j]}
              tipo="decimal" valor={regra[nome]} set={(v) => editarRegra(i, { [nome]: normalizarDecimal(v) || null })} />)}
            <BuscaCatalogo valor={regra.interage_com_id} set={(m) => editarRegra(i, { interage_com_id: m.id })} />
          </Campos>
          <Check label="Bloquear aplicação quando a regra disparar" valor={regra.bloquear} set={(v) => editarRegra(i, { bloquear: v })} />
          <button type="button" className={botao} onClick={() => setRascunho({
            ...rascunho, regras: rascunho.regras.filter((_, j) => i !== j),
          })}>Remover regra</button>
        </div>
      ))}
      <button type="button" className={botao} onClick={() => setRascunho({
        ...rascunho, regras: [...rascunho.regras, {
          aviso: "", especie: null, indicacao: null, peso_min: null, peso_max: null, mg_min: null, mg_max: null,
          interage_com_id: null, bloquear: false,
        }],
      })}>Adicionar regra clínica</button>
      <div>
        <button type="button" className={botaoPrimario} onClick={() => void salvar()}>Salvar no catálogo</button>
        {estado ? <p role="status" className="mt-2 text-sm">{estado}</p> : null}
      </div>
    </fieldset>
  </details>;
}

function EditorItem({ item, editar }: { item: ItemPreset; editar: (v: Partial<ItemPreset>) => void }) {
  const [config, setConfig] = useState<ConfigMedicamento | null>(null);
  const [falha, setFalha] = useState("");
  useEffect(() => {
    setConfig(null);
    setFalha("");
    if (!item.medicamento_id) return;
    const controller = new AbortController();
    api.get<ConfigMedicamento>(`${PRESETS_API}/medicamentos/${item.medicamento_id}`, { signal: controller.signal })
      .then(({ data }) => setConfig(data))
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setFalha(extractApiErrorMessageSync(error, "Falha ao carregar o catálogo."));
      });
    return () => controller.abort();
  }, [item.medicamento_id]);

  return <div className="space-y-3">
    <Campos>
      <Campo label="Nome do item" valor={item.nome} set={(v) => editar({ nome: v })} />
      <label className="grid gap-1 text-sm">Seleção inicial
        <select className={campo} value={item.selecao} onChange={(e) => editar({ selecao: e.target.value as ItemPreset["selecao"] })}>
          <option value="padrao">Padrão</option><option value="opcional">Opcional</option><option value="condicional">Condicional</option>
        </select>
      </label>
      {item.selecao === "condicional" ? <Campo label="Condição a confirmar" valor={item.condicao} tipo="textarea"
        set={(v) => editar({ condicao: v })} /> : null}
      <Campo label={item.grupo === "orientacao" ? "Orientação" : "Instruções ou observações"} tipo="textarea" valor={item.texto}
        set={(v) => editar({ texto: v })} />
      {item.grupo === "exame" ? <BuscaCatalogo exame valor={item.catalogo_exame_id}
        set={(m) => editar({ catalogo_exame_id: m.id, nome: m.nome })} /> : null}
      {item.grupo === "retorno" ? <Campo label="Prazo (dias)" tipo="number" minimo={1} valor={item.retorno_dias}
        set={(v) => editar({ retorno_dias: numeroOpcional(v) })} /> : null}
    </Campos>
    {item.grupo === "medicamento" && item.posologia ? <>
      <BuscaCatalogo valor={item.medicamento_id}
        set={(m) => editar({ medicamento_id: m.id, nome: m.nome, apresentacao: null })} />
      {falha ? <p role="alert" className="text-sm">{falha}</p> : null}
      {item.medicamento_id && config ? <ConfigurarMedicamento key={item.medicamento_id} id={item.medicamento_id} config={config} onSave={setConfig} /> : null}
      <ApresentacaoSelect apresentacoes={(config ?? vazio).apresentacoes} valor={item.apresentacao} set={(v) => editar({ apresentacao: v })} />
      <Campo label="Referência clínica (microgramas/kg)" valor={item.referencia_mcg_kg} tipo="decimal"
        set={(v) => editar({ referencia_mcg_kg: normalizarDecimal(v) || null })} />
      <Check label="Exigir tabela por faixa de peso" valor={Boolean(item.exige_faixas)} set={(v) => editar({ exige_faixas: v })} />
      <EditorPosologia pos={item.posologia} set={(v) => editar({ posologia: v })} podeEditarFaixas apresentacoes={(config ?? vazio).apresentacoes} />
    </> : null}
  </div>;
}

export default function PresetsClinicosAdmin({ modelos, publicados, atualizar }: {
  modelos: Preset[]; publicados: Preset[]; atualizar: () => Promise<void>;
}) {
  const [atual, setAtual] = useState<Preset | null>(null);
  const [draft, setDraft] = useState<DefinicaoPreset | null>(null);
  const [origem, setOrigem] = useState("");
  const [historico, setHistorico] = useState<Preset[]>([]);
  const [busy, setBusy] = useState(false);
  const [mensagem, setMensagem] = useState("");
  const [tags, setTags] = useState("");
  const [abertos, setAbertos] = useState<Record<string, boolean>>({});

  function editar(modelo: Preset | null) {
    const definicao = { ...(modelo?.definicao ?? novoPreset()) };
    if ("medicamentos" in definicao) delete definicao.medicamentos;
    setAtual(modelo);
    setDraft(definicao);
    setOrigem("");
    setHistorico([]);
    setAbertos({});
    setMensagem("");
    setTags(definicao.tags.join(", "));
  }

  async function executar(op: () => Promise<void>) {
    setBusy(true);
    setMensagem("");
    try { await op(); }
    catch (error) { setMensagem(extractApiErrorMessageSync(error, "Não foi possível concluir a operação.")); }
    finally { setBusy(false); }
  }

  function mover(i: number, direcao: number) {
    if (!draft) return;
    const itens = [...draft.itens];
    [itens[i], itens[i + direcao]] = [itens[i + direcao], itens[i]];
    setDraft({ ...draft, itens });
  }

  function incorporar() {
    const fonte = publicados.find((p) => String(p.id) === origem);
    if (!fonte || !draft) return;
    const ids = new Set(draft.itens.map((item) => item.medicamento_id).filter(Boolean));
    const nomes = new Set(draft.itens.map((item) => `${item.grupo}:${item.nome.toLowerCase()}`));
    const itens = fonte.definicao.itens.filter((item) => !ids.has(item.medicamento_id) && !nomes.has(`${item.grupo}:${item.nome.toLowerCase()}`));
    if (!itens.length) return;
    setDraft({
      ...draft, itens: [...draft.itens, ...itens.map((item) => ({ ...item, chave: crypto.randomUUID() }))],
      fontes_incorporadas: [...draft.fontes_incorporadas.filter((orig) => orig.id !== fonte.id), { id: fonte.id, versao: fonte.versao }],
    });
  }

  return <div className="space-y-4">
    <div className="flex flex-wrap gap-2">
      <button type="button" className={botaoPrimario} disabled={busy} onClick={() => editar(null)}>Novo preset</button>
      {draft ? <button type="button" className={botao} disabled={busy} onClick={() => { setDraft(null); setHistorico([]); }}>Fechar edição</button> : null}
    </div>
    {mensagem ? <p role="status" className="rounded-lg bg-slate-100 p-2 text-sm">{mensagem}</p> : null}
    {!draft ? <ul className="space-y-2">
      {modelos.map((m) => <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm">
        <div><strong>{m.definicao.nome}</strong><p>{m.status} · v{m.versao} · {m.autor}{m.versao_ativa && m.versao_ativa !== m.versao ? ` · ativa v${m.versao_ativa}` : ""}</p></div>
        <button type="button" className={botao} disabled={busy} onClick={() => editar(m)}>Editar</button>
      </li>)}
    </ul> : <fieldset disabled={busy} className="space-y-4">
      <Campos>
        {([
          ["nome", "Nome"], ["especie", "Espécie"], ["categoria", "Categoria"], ["subcategoria", "Subcategoria"],
          ["indicacao", "Indicação clínica"], ["estagio", "Estágio"],
        ] as const).map(([chave, label]) => <Campo key={chave} label={label} valor={draft[chave]}
          opcoes={Array.from(new Set(modelos.map((m) => m.definicao[chave]).filter(Boolean)))}
          set={(v) => setDraft({ ...draft, [chave]: v })} />)}
        <Campo label="Tags separadas por vírgulas" valor={tags} set={setTags} />
        {([["descricao", "Descrição"], ["observacoes", "Observações"], ["contraindicacoes", "Contraindicações"],
          ["fonte", "Fonte ou referência"]] as const).map(([chave, label]) => (
          <Campo key={chave} label={label} tipo="textarea" valor={draft[chave]} set={(v) => setDraft({ ...draft, [chave]: v })} />
        ))}
      </Campos>
      <div className="flex flex-wrap items-end gap-2">
        <label className="grid gap-1 text-sm">Incorporar itens de versão publicada
          <select className={campo} value={origem} onChange={(e) => setOrigem(e.target.value)}>
            <option value="">Selecionar preset</option>
            {publicados.filter((p) => p.id !== atual?.id).map((p) => (
              <option value={p.id} key={p.id}>{p.definicao.nome} · {p.definicao.especie} · v{p.versao}</option>
            ))}
          </select>
        </label>
        <button type="button" className={botao} disabled={!origem} onClick={incorporar}>Incorporar</button>
      </div>
      {draft.itens.map((item, i) => <details className="rounded-lg border p-3" key={item.chave}
        onToggle={(e) => { const aberto = e.currentTarget.open; setAbertos((prev) => ({ ...prev, [item.chave]: aberto })); }}>
        <summary className="cursor-pointer font-medium">{item.nome || "Novo item"} · {grupos[item.grupo]}</summary>
        <div className="mt-3 space-y-3">
          {abertos[item.chave] ? <EditorItem item={item} editar={(v) => setDraft({ ...draft, itens: draft.itens.map((it, j) => j === i ? { ...it, ...v } : it) })} /> : null}
          <div className="flex flex-wrap gap-2">
            <button type="button" className={botao} disabled={i === 0} onClick={() => mover(i, -1)}>Subir</button>
            <button type="button" className={botao} disabled={i === draft.itens.length - 1} onClick={() => mover(i, 1)}>Descer</button>
            <button type="button" className={botao} onClick={() => setDraft({ ...draft, itens: draft.itens.filter((_, j) => i !== j) })}>Remover item</button>
          </div>
        </div>
      </details>)}
      <div className="flex flex-wrap gap-2">
        {(Object.keys(grupos) as ItemPreset["grupo"][]).map((grupo) => <button key={grupo} type="button" className={botao}
          onClick={() => setDraft({ ...draft, itens: [...draft.itens, novoItem(grupo)] })}>
          Adicionar {({ medicamento: "medicamento", exame: "exame", orientacao: "orientação", retorno: "retorno" })[grupo]}
        </button>)}
      </div>
      <div className="flex flex-wrap gap-2 border-t pt-3">
        <button type="button" className={botaoPrimario} onClick={() => void executar(async () => {
          const payload = { revisao: atual?.versao ?? 0, definicao: { ...draft, tags: tags.split(",").map((t) => t.trim()).filter(Boolean) } };
          const { data } = atual
            ? await api.put<Preset>(`${PRESETS_API}/modelos/${atual.id}`, payload)
            : await api.post<Preset>(PRESETS_API, payload);
          editar(data); setMensagem("Rascunho salvo."); await atualizar();
        })}>Salvar rascunho</button>
        {atual ? <>
          {(["publicar", "duplicar", "desativar"] as const).map((acao) => <button key={acao} type="button"
            className={botao} disabled={acao === "publicar" ? atual.status === "ativo" : acao === "desativar" && atual.status === "inativo"}
            onClick={() => void executar(async () => {
              const { data } = await api.post<Preset>(`${PRESETS_API}/modelos/${atual.id}/${acao}`, { revisao: atual.versao });
              editar(data); setMensagem(`Versão ${data.versao} · ${data.status}.`); await atualizar();
            })}>{({ publicar: "Publicar versão salva", duplicar: "Duplicar versão salva", desativar: "Desativar" })[acao]}</button>)}
          <button type="button" className={botao} onClick={() => void executar(async () => {
            const { data } = await api.get<Preset[]>(`${PRESETS_API}/modelos/${atual.id}/historico`);
            setHistorico(data);
          })}>Ver histórico</button>
        </> : null}
      </div>
      {historico.length ? <ul className="space-y-1 text-sm">
        {historico.map((v) => <li key={v.versao}>
          <details className="rounded-lg border p-2">
            <summary>v{v.versao} · {v.status} · {v.autor} · {new Date(v.criado_em).toLocaleString("pt-BR")} · {v.definicao.nome}</summary>
            <p className="mt-1">{v.definicao.especie} · {v.definicao.indicacao}</p>
            <p>{v.definicao.fonte}</p>
            <ul className="list-disc pl-6">
              {v.definicao.itens.map((item) => <li key={item.chave}>{item.nome} · {grupos[item.grupo]} · {item.selecao}
                {item.posologia ? ` · ${item.posologia.dose ?? "Por faixa"} ${item.posologia.unidade}` : ""}
              </li>)}
            </ul>
          </details>
        </li>)}
      </ul> : null}
    </fieldset>}
  </div>;
}
