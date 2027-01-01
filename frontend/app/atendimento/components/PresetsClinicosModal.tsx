"use client";

import { useEffect, useMemo, useState } from "react";
import api from "@/lib/axios";
import { extractApiErrorMessageSync } from "@/lib/api-error";
import Modal from "./Modal";
import PresetsClinicosAdmin, { BuscaCatalogo } from "./PresetsClinicosAdmin";
import {
  chaveItem, decimalValido, grupos, normalizarDecimal, novaPosologia, PRESETS_API,
  type ConfigMedicamento, type Escolha, type ItemPreset, type PesoContexto, type Preset, type Revisao,
} from "./presets-clinicos";
import {
  ApresentacaoSelect, botao, botaoPrimario, Campo, Campos, Check, EditorPosologia,
} from "./PresetsClinicosCampos";

type Lista = { itens: Preset[]; pode_administrar: boolean };
type RevisaoPronta = { dados: Revisao; chave: string };
const normalizar = (v: string) => v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();

function EditorEscolha({ item, preset, escolha, atualizar }: {
  item: ItemPreset; preset: Preset; escolha: Escolha; atualizar: (dados: Partial<Escolha>) => void;
}) {
  const pos = escolha.ajuste_posologia ?? item.posologia;
  const alternativa = escolha.medicamento_alternativo_id;
  const [config, setConfig] = useState<ConfigMedicamento | null>(null);
  const [erroAlternativa, setErroAlternativa] = useState("");
  useEffect(() => {
    setConfig(null);
    setErroAlternativa("");
    if (!alternativa) return;
    const controller = new AbortController();
    api.get<ConfigMedicamento>(`${PRESETS_API}/medicamentos/${alternativa}`, { signal: controller.signal })
      .then(({ data }) => setConfig(data))
      .catch((e: unknown) => {
        if (!controller.signal.aborted) setErroAlternativa(extractApiErrorMessageSync(e, "Falha ao carregar a apresentação alternativa."));
      });
    return () => controller.abort();
  }, [alternativa]);

  const apresentacoes = alternativa
    ? config?.apresentacoes ?? []
    : preset.definicao.medicamentos?.[String(item.medicamento_id)]?.apresentacoes ?? [];
  const usaPesosExatos = Boolean(item.exige_faixas && pos?.faixas.length &&
    pos.faixas.every((faixa) => Number(faixa.acima_kg) === Number(faixa.ate_kg)));
  return <div className="space-y-3 py-2">
    {item.condicao ? <Check label={item.condicao} valor={escolha.indicacao_confirmada}
      set={(v) => atualizar({ indicacao_confirmada: v })} /> : null}
    {pos && item.grupo === "medicamento" ? (
      <>
        <p className="text-sm text-slate-700">
          {pos.faixas.length ? (usaPesosExatos ? "Posologia por peso da bula" : "Posologia por faixa de peso") : `${pos.dose} ${pos.unidade}`} · {pos.via} · a cada {pos.intervalo_horas} h
          {pos.continuo ? " · uso contínuo" : ""}
          {pos.quantidade_doses ? ` · ${pos.quantidade_doses} doses` : ""}
          {pos.duracao_dias ? ` · ${pos.duracao_dias} dias` : ""}
        </p>
        <Campos>
          {!pos.faixas.some((faixa) => faixa.apresentacao) ? <ApresentacaoSelect
            valor={escolha.apresentacao ?? (alternativa ? null : item.apresentacao)} apresentacoes={apresentacoes}
            set={(v) => atualizar({ apresentacao: v ?? undefined, dose_prescrita: undefined })} /> : null}
          {!usaPesosExatos ? <Campo label="Ajuste manual da dose por administração" tipo="decimal" valor={escolha.dose_prescrita}
            set={(v) => atualizar({ dose_prescrita: normalizarDecimal(v) || undefined })} /> : null}
          {pos.dias_do_evento !== null ? <Campo label="Data do evento" tipo="date" valor={escolha.data_evento}
            set={(v) => atualizar({ data_evento: v || undefined })} /> : null}
        </Campos>
        {!item.exige_faixas ? <details>
          <summary className="cursor-pointer text-sm font-semibold text-teal-800">Substituir medicamento</summary>
          <div className="mt-2 space-y-2">
            <BuscaCatalogo valor={alternativa} set={(med) => atualizar({
              medicamento_alternativo_id: med.id, apresentacao: undefined, dose_prescrita: undefined,
              ajuste_posologia: novaPosologia(), data_evento: undefined, texto: "",
            })} />
            {alternativa ? <button type="button" className={botao} onClick={() => atualizar({
              medicamento_alternativo_id: undefined, apresentacao: undefined, dose_prescrita: undefined,
              ajuste_posologia: undefined, data_evento: undefined, texto: undefined,
            })}>Restaurar medicamento do preset</button> : null}
            {erroAlternativa ? <p role="alert">{erroAlternativa}</p> : null}
          </div>
        </details> : null}
        <details open={alternativa ? true : undefined}>
          <summary className="cursor-pointer text-sm font-semibold text-teal-800">Editar posologia</summary>
          <div className="mt-2"><EditorPosologia pos={pos} apresentacoes={apresentacoes}
            set={(v) => atualizar({ ajuste_posologia: v, dose_prescrita: undefined })} /></div>
        </details>
      </>
    ) : null}
    {item.grupo === "exame" ? <Campo label="Nome do exame na solicitação" valor={escolha.exame_nome ?? item.nome}
      set={(v) => atualizar({ exame_nome: v })} /> : null}
    {item.grupo === "retorno" ? <Campo label="Retorno em dias" tipo="number" minimo={1}
      valor={escolha.retorno_dias ?? item.retorno_dias}
      set={(v) => atualizar({ retorno_dias: v ? Number(v) : undefined })} /> : null}
    <Campo label={item.grupo === "orientacao" ? "Orientação revisada" : "Instruções ou observações"}
      tipo="textarea" valor={escolha.texto ?? item.texto} set={(v) => atualizar({ texto: v })} />
  </div>;
}

export default function PresetsClinicosModal({ id, podeAplicar, fechar, aplicado }: {
  id: number | null; podeAplicar: boolean; fechar: () => void; aplicado: (id: number) => Promise<void>;
}) {
  const [publicados, setPublicados] = useState<Preset[]>([]);
  const [modelos, setModelos] = useState<Preset[]>([]);
  const [podeAdministrar, setPodeAdministrar] = useState(false);
  const [administrar, setAdministrar] = useState(false);
  const [busca, setBusca] = useState("");
  const [especie, setEspecie] = useState("");
  const [categoria, setCategoria] = useState("");
  const [indicacao, setIndicacao] = useState("");
  const [favoritos, setFavoritos] = useState(false);
  const [selecionados, setSelecionados] = useState<Preset[]>([]);
  const [escolhas, setEscolhas] = useState<Record<string, Escolha>>({});
  const [ctx, setCtx] = useState<PesoContexto | null>(null);
  const [especieConfirmada, setEspecieConfirmada] = useState(false);
  const [pesoConfirmado, setPesoConfirmado] = useState(false);
  const [revisao, setRevisao] = useState<RevisaoPronta | null>(null);
  const [revisado, setRevisado] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState("");
  const [erroContexto, setErroContexto] = useState("");

  async function carregar() {
    const { data } = await api.get<Lista>(PRESETS_API);
    setPublicados(data.itens);
    setPodeAdministrar(data.pode_administrar);
    if (data.pode_administrar) {
      const resposta = await api.get<Lista>(PRESETS_API, { params: { administrar: true } });
      setModelos(resposta.data.itens);
    }
  }

  useEffect(() => {
    void carregar().catch((error: unknown) => setErro(extractApiErrorMessageSync(error, "Falha ao carregar a biblioteca.")))
      .finally(() => setCarregando(false));
  }, []);

  useEffect(() => {
    setCtx(null);
    setRevisao(null);
    setEspecieConfirmada(false);
    setPesoConfirmado(false);
    setErroContexto("");
    if (!id || !podeAplicar) return;
    const controller = new AbortController();
    api.get<PesoContexto>(`${PRESETS_API}/atendimento/${id}/contexto`, { signal: controller.signal })
      .then(({ data }) => { if (!controller.signal.aborted) setCtx(data); })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setErroContexto(extractApiErrorMessageSync(error, "Falha ao carregar a triagem."));
      });
    return () => controller.abort();
  }, [id, podeAplicar]);

  const filtros = useMemo(() => publicados.filter((p) => {
    const d = p.definicao;
    return (!favoritos || p.favorito) && (!especie || especie === d.especie) && (!categoria || categoria === d.categoria) &&
      normalizar(d.indicacao).includes(normalizar(indicacao)) &&
      normalizar([d.nome, d.indicacao, d.subcategoria, ...d.tags].join(" ")).includes(normalizar(busca));
  }), [publicados, favoritos, especie, categoria, indicacao, busca]);

  function invalidar() {
    setRevisao(null);
    setRevisado(false);
    setErro("");
  }

  function editar(preset: Preset, item: ItemPreset, update: Partial<Escolha>) {
    const chave = chaveItem(preset, item);
    setEscolhas((prev) => ({ ...prev, [chave]: { ...prev[chave], ...update } }));
    invalidar();
  }

  function selecionar(preset: Preset) {
    invalidar();
    if (selecionados.some((p) => p.id === preset.id)) {
      setSelecionados(selecionados.filter((p) => p.id !== preset.id));
      return;
    }
    setSelecionados([...selecionados, preset]);
    setEscolhas((prev) => ({
      ...prev, ...Object.fromEntries(preset.definicao.itens.map((item) => [
        chaveItem(preset, item), { ligado: item.selecao === "padrao", indicacao_confirmada: false },
      ])),
    }));
  }

  function payload() {
    const itens = selecionados.flatMap((p) => p.definicao.itens.flatMap((item) => {
      const { ligado, ...escolha } = escolhas[chaveItem(p, item)];
      return ligado ? [{ ...escolha, preset_id: p.id, versao: p.versao, chave: item.chave }] : [];
    }));
    return { contexto: ctx?.contexto, peso_confirmado: pesoConfirmado, especie_confirmada: especieConfirmada, itens };
  }

  async function revisarAplicacao() {
    if (!id) return;
    invalidar();
    const dados = payload();
    if (dados.itens.some((item) => item.dose_prescrita && !decimalValido(item.dose_prescrita))) {
      setErro("Informe uma dose prescrita positiva com até oito casas decimais.");
      return;
    }
    const dosesInvalidas = dados.itens.some(({ ajuste_posologia: pos }) => pos && (
      !Number.isInteger(pos.intervalo_horas) || pos.intervalo_horas < 1 ||
      (!pos.faixas.length && (!pos.dose || !decimalValido(pos.dose))) ||
      !pos.via.trim() ||
      (pos.unidade === "mg/kg/dia" && 24 % pos.intervalo_horas !== 0) ||
      [pos.duracao_dias, pos.quantidade_doses, pos.ciclos, pos.intervalo_ciclos_dias]
        .some((v) => v !== null && (!Number.isInteger(v) || v < 1))
    ));
    if (dosesInvalidas) {
      setErro("Confira a dose, a via, o intervalo e as quantidades antes de calcular.");
      return;
    }
    setBusy(true);
    try {
      const { data } = await api.post<Revisao>(`${PRESETS_API}/atendimento/${id}/revisar`, dados);
      setRevisao({ dados: data, chave: crypto.randomUUID() });
    } catch (error) { setErro(extractApiErrorMessageSync(error, "Não foi possível calcular a prévia.")); }
    finally { setBusy(false); }
  }

  async function aplicar() {
    if (!id || !revisao || !revisado || !podeAplicar) return;
    setBusy(true);
    setErro("");
    try {
      await api.post(`${PRESETS_API}/atendimento/${id}/aplicar`, {
        ...payload(), revisao_id: revisao.chave, revisao: revisao.dados.revisao, revisar_alertas: true,
      });
      await aplicado(id);
      fechar();
    } catch (error) { setErro(extractApiErrorMessageSync(error, "Não foi possível aplicar. Atualize a prévia.")); }
    finally { setBusy(false); }
  }

  async function favoritar(preset: Preset) {
    try {
      await api.put(`${PRESETS_API}/modelos/${preset.id}/favorito`, null, { params: { marcado: !preset.favorito } });
      await carregar();
    } catch (error) { setErro(extractApiErrorMessageSync(error, "Não foi possível atualizar o favorito.")); }
  }

  const dataPeso = ctx?.peso_data.split("-").reverse().join("/");
  const podeRevisar = Boolean(podeAplicar && ctx?.peso_kg && especieConfirmada &&
    (!ctx.peso_desatualizado || pesoConfirmado) && payload().itens.length);
  return <Modal titleId="presets-clinicos-titulo" onClose={fechar} closeOnEscape={!busy} closeOnOverlayClick={false}
    overlayClassName="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/60 p-2 sm:p-5"
    contentClassName="relative flex max-h-[95dvh] w-full max-w-5xl flex-col overflow-y-auto rounded-2xl bg-white text-slate-900 shadow-2xl">
    <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 border-b bg-white p-4">
      <h2 id="presets-clinicos-titulo" className="text-lg font-semibold">Presets clínicos</h2>
      <div className="flex flex-wrap gap-2">
        {podeAdministrar ? <button type="button" className={botao} disabled={busy}
          onClick={() => { setAdministrar(!administrar); setErro(""); }}>
          {administrar ? "Abrir biblioteca" : "Administrar presets"}
        </button> : null}
        <button type="button" className={botao} disabled={busy} onClick={fechar}>Fechar</button>
      </div>
    </div>
    <div className="space-y-4 p-4">
      {erro ? <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-900">{erro}</p> : null}
      {carregando ? <p role="status">Carregando biblioteca…</p> : null}
      {administrar ? <PresetsClinicosAdmin modelos={modelos} publicados={publicados} atualizar={carregar} /> : (
        <fieldset className="space-y-4" disabled={busy}>
          <Campos>
            <Campo label="Buscar por nome ou tag" valor={busca} set={setBusca} />
            <Campo label="Espécie" valor={especie} set={setEspecie} opcoes={[...new Set(publicados.map((p) => p.definicao.especie))]} />
            <Campo label="Categoria" valor={categoria} set={setCategoria} opcoes={[...new Set(publicados.map((p) => p.definicao.categoria))]} />
            <Campo label="Indicação" valor={indicacao} set={setIndicacao} />
          </Campos>
          <Check label="Somente favoritos" valor={favoritos} set={setFavoritos} />
          {!carregando && !filtros.length ? <p className="text-sm text-slate-600">Nenhum preset publicado corresponde aos filtros.</p> : null}
          <ul className="grid gap-2 sm:grid-cols-2">
            {filtros.map((preset) => (
              <li className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3" key={preset.id}>
                <div className="text-sm"><strong>{preset.definicao.nome}</strong><p>{preset.definicao.especie} · {preset.definicao.categoria} · v{preset.versao}</p></div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className={botao} aria-pressed={selecionados.some((p) => p.id === preset.id)}
                    onClick={() => selecionar(preset)}>{selecionados.some((p) => p.id === preset.id) ? "Remover da seleção" : "Selecionar"}</button>
                  <button type="button" className={botao} aria-pressed={preset.favorito} onClick={() => void favoritar(preset)}>
                    {preset.favorito ? "Remover favorito" : "Favoritar"}
                  </button>
                </div>
              </li>
            ))}
          </ul>
          {!podeAplicar ? <p className="text-sm text-slate-700">Abra um atendimento em andamento e salve a triagem para aplicar.</p> : null}
          {erroContexto ? <p role="alert" className="text-sm text-rose-900">{erroContexto}</p> : null}
          {ctx && selecionados.length > 0 ? (
            <section className="space-y-2 rounded-lg bg-slate-100 p-3">
              <h3 className="font-semibold">Triagem</h3>
              <p className="text-sm">{ctx.peso_kg ? `${ctx.peso_kg} kg · ${dataPeso} · ${ctx.peso_origem}` : "Registre um peso positivo na triagem para continuar."}</p>
              {ctx.especie ? <Check label={`Confirmo a espécie do paciente (${ctx.especie})`} valor={especieConfirmada}
                set={(v) => { setEspecieConfirmada(v); invalidar(); }} /> : <p>Preencha a espécie no cadastro do paciente.</p>}
              {ctx.peso_kg && ctx.peso_desatualizado ? <Check
                label="A medição é de outra data. Confirmo que esse peso ainda é adequado para a prescrição."
                valor={pesoConfirmado} set={(v) => { setPesoConfirmado(v); invalidar(); }} /> : null}
            </section>
          ) : null}
          {selecionados.map((preset) => (
            <section className="space-y-3 rounded-xl border p-3 sm:p-4" key={preset.id}>
              <h3 className="font-semibold">{preset.definicao.nome}</h3>
              <p className="text-sm">{preset.definicao.indicacao}{preset.definicao.estagio ? ` · ${preset.definicao.estagio}` : ""}</p>
              {preset.definicao.descricao ? <p className="text-sm">{preset.definicao.descricao}</p> : null}
              {preset.definicao.fonte ? <p className="text-sm text-slate-600">{preset.definicao.fonte}</p> : null}
              {(Object.keys(grupos) as ItemPreset["grupo"][]).map((grupo) => {
                const itens = preset.definicao.itens.filter((item) => item.grupo === grupo);
                if (!itens.length) return null;
                return <div className="space-y-2" key={grupo}>
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <h4 className="text-sm font-semibold">{grupos[grupo]}</h4>
                    <button type="button" className={botao} onClick={() => {
                      setEscolhas((prev) => ({
                        ...prev, ...Object.fromEntries(itens.map((item) => {
                          const k = chaveItem(preset, item);
                          return [k, { ...prev[k], ligado: false }];
                        })),
                      }));
                      invalidar();
                    }}>Desmarcar grupo</button>
                  </div>
                  {itens.map((item) => {
                    const escolha = escolhas[chaveItem(preset, item)];
                    return <div className="rounded-lg border p-2" key={item.chave}>
                      <Check label={`${item.nome}${item.selecao === "condicional" ? " · condicional" : item.selecao === "opcional" ? " · opcional" : ""}`}
                        valor={escolha.ligado} set={(v) => editar(preset, item, { ligado: v })} />
                      {escolha.ligado ? <EditorEscolha item={item} preset={preset} escolha={escolha}
                        atualizar={(v) => editar(preset, item, v)} /> : null}
                    </div>;
                  })}
                </div>;
              })}
            </section>
          ))}
          {selecionados.length ? <button type="button" className={botaoPrimario} disabled={!podeRevisar}
            onClick={() => void revisarAplicacao()}>Calcular prévia</button> : null}
          {revisao ? (
            <section className="space-y-3 rounded-xl border border-teal-200 bg-teal-50 p-3">
              <h3 className="font-semibold">Prévia para revisão veterinária</h3>
              <ul className="space-y-1 text-sm">
                {revisao.dados.itens.map((item) => <li key={`${item.preset_id}:${item.chave}`}>
                  <strong>{item.nome}</strong>{item.calculo ? ` · ${item.calculo.apresentacao} · calculada ${item.calculo.calculada} ${item.calculo.unidade} · prescrita ${item.calculo.prescrita} ${item.calculo.unidade} · diferença ${item.calculo.diferenca} · ${item.calculo.doses} doses` : ""}
                  {item.calculo && item.calculo.unidade !== "mg"
                    ? ` · dispensar ${item.calculo.quantidade} ${item.calculo.unidade === "comprimido" && item.calculo.quantidade !== "1" ? "comprimidos" : item.calculo.unidade}`
                    : ""}
                  {item.calculo?.inicio ? ` · início em ${item.calculo.inicio.split("-").reverse().join("/")}` : ""}
                  {item.calculo?.prescrita_mcg_kg
                    ? ` · ${item.calculo.prescrita_mcg_kg} µg/kg (referência ${item.calculo.referencia_mcg_kg} µg/kg)` : ""}
                  {item.texto ? ` · ${item.texto}` : ""}
                  {item.retorno_dias ? ` · ${item.retorno_dias} dias` : ""}
                </li>)}
              </ul>
              {revisao.dados.pendencias.length ? <ul role="alert" className="space-y-1 text-sm text-rose-900">
                {revisao.dados.pendencias.map((p) => <li key={p.chave ?? p.nome}><strong>{p.nome}</strong> · {p.mensagem}</li>)}
              </ul> : null}
              {revisao.dados.alertas.length ? <ul className="list-disc space-y-1 pl-4 text-sm text-amber-900">
                {revisao.dados.alertas.map((alerta) => <li key={alerta}>{alerta}</li>)}
              </ul> : null}
              <Check label="Revisei as doses, a indicação e os avisos dos itens selecionados" valor={revisado} set={setRevisado}
                disabled={Boolean(revisao.dados.pendencias.length)} />
              <button type="button" className={botaoPrimario} disabled={!revisado || !podeRevisar || Boolean(revisao.dados.pendencias.length)}
                onClick={() => void aplicar()}>Aplicar ao rascunho do atendimento</button>
            </section>
          ) : null}
        </fieldset>
      )}
    </div>
  </Modal>;
}
