export const PRESETS_API = "/atendimentos/presets-clinicos";

export const grupos = {
  medicamento: "Medicamentos",
  exame: "Exames",
  orientacao: "Orientações",
  retorno: "Retornos",
};

export const unidades = [
  "mg/kg/dose", "mg/kg/dia", "mg/animal", "mcg/kg", "mL/kg", "mL/animal", "comprimido/animal",
] as const;

export type Posologia = {
  unidade: (typeof unidades)[number];
  dose: string | null;
  faixas: Array<{ acima_kg: string; ate_kg: string; dose: string; apresentacao: string | null }>;
  via: string;
  intervalo_horas: number;
  duracao_dias: number | null;
  quantidade_doses: number | null;
  continuo: boolean;
  dias_do_evento: number | null;
  ciclos: number;
  intervalo_ciclos_dias: number | null;
};

export type Apresentacao = {
  nome: string;
  forma: "livre" | "capsula" | "liquido" | "comprimido";
  concentracao: string | null;
  passo: string | null;
  fonte: string;
};

export type Regra = {
  aviso: string;
  especie: string | null;
  indicacao: string | null;
  peso_min: string | null;
  peso_max: string | null;
  mg_min: string | null;
  mg_max: string | null;
  interage_com_id: number | null;
  bloquear: boolean;
};

export type ConfigMedicamento = { apresentacoes: Apresentacao[]; regras: Regra[] };
export type ItemPreset = {
  chave: string;
  nome: string;
  grupo: keyof typeof grupos;
  selecao: "padrao" | "opcional" | "condicional";
  texto: string;
  condicao: string;
  medicamento_id: number | null;
  catalogo_exame_id: number | null;
  posologia: Posologia | null;
  apresentacao: string | null;
  retorno_dias: number | null;
  exige_faixas: boolean;
  referencia_mcg_kg?: string | null;
};

export type DefinicaoPreset = {
  nome: string;
  especie: string;
  categoria: string;
  subcategoria: string;
  indicacao: string;
  estagio: string;
  descricao: string;
  observacoes: string;
  contraindicacoes: string;
  fonte: string;
  tags: string[];
  fontes_incorporadas: Array<{ id: number; versao: number }>;
  itens: ItemPreset[];
};

export type Preset = {
  id: number;
  versao: number;
  versao_ativa: number | null;
  status: "rascunho" | "ativo" | "inativo";
  autor: string;
  criado_em: string;
  favorito: boolean;
  definicao: DefinicaoPreset & { medicamentos?: Record<string, ConfigMedicamento> };
};

export type PesoContexto = {
  contexto: string;
  especie: string;
  peso_kg: string | null;
  peso_origem: string;
  peso_data: string;
  peso_desatualizado: boolean;
};

export type Escolha = {
  ligado: boolean;
  indicacao_confirmada: boolean;
  medicamento_alternativo_id?: number;
  apresentacao?: string;
  dose_prescrita?: string;
  data_evento?: string;
  ajuste_posologia?: Posologia;
  exame_nome?: string;
  texto?: string;
  retorno_dias?: number;
};

export type Revisao = {
  revisao: string;
  alertas: string[];
  pendencias: Array<{ chave?: string; nome: string; mensagem: string }>;
  itens: Array<{
    preset_id: number;
    chave: string;
    nome: string;
    grupo: ItemPreset["grupo"];
    texto: string;
    retorno_dias?: number;
    calculo?: {
      calculada: string;
      prescrita: string;
      diferenca: string;
      unidade: string;
      apresentacao: string;
      doses: number;
      quantidade: string;
      inicio: string | null;
      referencia_mcg_kg?: string;
      prescrita_mcg_kg?: string;
    };
  }>;
};

export const novaPosologia = (): Posologia => ({
  unidade: "mg/kg/dose", dose: null, faixas: [], via: "", intervalo_horas: 0, duracao_dias: null,
  quantidade_doses: null, continuo: false, dias_do_evento: null, ciclos: 1, intervalo_ciclos_dias: null,
});

export const novoItem = (grupo: ItemPreset["grupo"]): ItemPreset => ({
  chave: crypto.randomUUID(), nome: "", grupo, selecao: "padrao", condicao: "", texto: "",
  medicamento_id: null, catalogo_exame_id: null, posologia: grupo === "medicamento" ? novaPosologia() : null,
  apresentacao: null, retorno_dias: null, exige_faixas: false,
});

export const novoPreset = (): DefinicaoPreset => ({
  nome: "", especie: "", categoria: "", subcategoria: "", indicacao: "", estagio: "",
  descricao: "", observacoes: "", contraindicacoes: "", fonte: "", tags: [], fontes_incorporadas: [], itens: [],
});

export function decimalValido(valor: string) {
  return /^(?:\d+)(?:[.,]\d{1,8})?$/.test(valor) && Number(valor.replace(",", ".")) > 0;
}

export const numeroOpcional = (valor: string) => valor === "" ? null : Number(valor);
export const normalizarDecimal = (valor: string) => valor.trim().replace(",", ".");
export const chaveItem = (preset: Preset, item: ItemPreset) => `${preset.id}:${item.chave}`;
