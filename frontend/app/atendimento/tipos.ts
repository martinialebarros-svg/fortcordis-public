import type { ClinicalFieldKey } from "@/lib/atendimento-clinical-notes";

export type Triagem = {
  peso: number | null;
  temperatura: number | null;
  frequencia_cardiaca: number | null;
  frequencia_respiratoria: number | null;
  pressao_arterial: string;
  saturacao_oxigenio: number | null;
  escore_condicion_corpo: number | null;
  mucosas: string;
  hidratacao: string;
  triagem_observacoes: string;
};

export type Diagnostico = {
  diagnostico_principal: string;
  diagnostico_secundario: string;
  diagnostico_diferencial: string;
  prognostico: string;
};

type Evolucao = {
  id: number;
  data_evolucao: string;
  descricao: string;
  sinais_vitais: string;
  responsavel_nome: string;
};

export type Anexo = {
  id: number;
  exame_id?: number | null;
  evolucao_id?: number | null;
  tipo: string;
  descricao: string;
  url: string;
  nome_original: string;
  tamanho?: number | null;
  mime_type?: string;
  origem?: string;
  download_url?: string | null;
  preview_disponivel?: boolean;
  created_at?: string;
};

export type ReceitaResumo = {
  id: number;
  sequencia: number;
  emitida_em: string | null;
  adendo_id?: number | null;
  orientacoes_gerais: string;
  retorno_dias: number | null;
  itens: PrescricaoItem[];
};

export type AdendoTipo = "evolucao" | "resultado_exame" | "receita_complementar" | "orientacao";

// Adendo: o que chega depois do encontro (exame que o tutor mandou dias
// depois, receita complementar, orientacao) sem virar atendimento novo.
export type Adendo = {
  id: number;
  atendimento_id: number;
  tipo: AdendoTipo;
  titulo: string;
  descricao: string;
  sinais_vitais?: string;
  data_evolucao: string;
  pos_conclusao: number;
  responsavel_nome: string;
  anexos: Anexo[];
  prescricao_id?: number | null;
  created_at?: string;
};

export type DocumentoAtendimentoTemplate = {
  id: number;
  nome: string;
  tipo: string;
  titulo_padrao: string;
  corpo_template: string;
  ativo: number;
  ordem: number;
  criado_por_nome?: string;
  created_at?: string;
  updated_at?: string;
};

export type DocumentoAtendimento = {
  versao?: string;
  id: number;
  atendimento_id: number;
  template_id?: number | null;
  titulo: string;
  corpo: string;
  status: string;
  criado_por_nome?: string;
  emitido_at?: string | null;
  created_at?: string;
  updated_at?: string;
  variaveis_vazias?: string[];
};

export type DocumentoAtendimentoForm = {
  versao?: string;
  atendimento_id?: number;
  id: number | null;
  template_id: number | null;
  titulo: string;
  corpo: string;
  status: string;
};

export type DocumentoTemplateForm = {
  id: number | null;
  nome: string;
  tipo: string;
  titulo_padrao: string;
  corpo_template: string;
  ordem: string;
  ativo: number;
};

export type AttachmentPreview = {
  anexo: Anexo;
  url: string;
  title: string;
  kind: "image" | "pdf";
  objectUrl?: string | null;
};

export type PendingExamUpload = {
  file: File;
  previewUrl: string | null;
  kind: "image" | "pdf" | "other";
};

type ConfirmDialogVariant = "default" | "destructive";

export type ConfirmDialogOptions = {
  titulo: string;
  descricao: string;
  variante?: ConfirmDialogVariant;
  confirmLabel?: string;
  cancelLabel?: string;
};

export type ConfirmDialogState = ConfirmDialogOptions & {
  resolve: (value: boolean) => void;
};

export type ExameFluxoStatus = "aguardando_arquivo" | "arquivo_anexado" | "interpretado" | "liberado_portal";
export type ExameFiltroRapido = "todos" | ExameFluxoStatus;

type Alerta = {
  id: number;
  tipo: string;
  titulo: string;
  descricao: string;
  gravidade: string;
};

type TimelineEvento = {
  data: string;
  tipo: string;
  titulo: string;
  descricao: string;
  status: string;
  referencia_id: number;
};

type TimelineGrupo = {
  ano: string;
  eventos: TimelineEvento[];
};

type PesoHistorico = {
  atendimento_id: number;
  data_atendimento: string;
  peso: number;
};

type TemperaturaHistorico = {
  atendimento_id: number;
  data_atendimento: string;
  temperatura: number;
};

type FrequenciaCardiacaHistorico = {
  atendimento_id: number;
  data_atendimento: string;
  frequencia_cardiaca: number;
};

type FrequenciaRespiratoriaHistorico = {
  atendimento_id: number;
  data_atendimento: string;
  frequencia_respiratoria: number;
};

export type PrescricaoHistorica = {
  id: number;
  orientacoes_gerais: string;
  retorno_dias?: number | null;
  total_itens: number;
  itens: PrescricaoItem[];
  created_at?: string | null;
  updated_at?: string | null;
};

export type AtendimentoHistorico = {
  id: number;
  data_atendimento: string;
  status: string;
  queixa_principal: string;
  diagnostico_principal: string;
  veterinario: string;
  peso?: number | null;
  tem_prescricao?: boolean;
  prescricao?: PrescricaoHistorica | null;
};

export type PrescricaoOrigem = {
  atendimento_id: number;
  data_atendimento: string;
};

export type HistoricoPaciente = {
  paciente: {
    id: number;
    nome: string;
    especie: string;
    raca: string;
    peso: number | null;
    nascimento?: string | null;
  };
  alertas: Alerta[];
  atendimentos: AtendimentoHistorico[];
  pesos?: PesoHistorico[];
  temperaturas?: TemperaturaHistorico[];
  frequencias_cardiacas?: FrequenciaCardiacaHistorico[];
  frequencias_respiratorias?: FrequenciaRespiratoriaHistorico[];
  timeline: TimelineGrupo[];
};

export type ExameSolicitacao = {
  id?: number;
  catalogo_exame_id?: number | null;
  painel_exame_id?: number | null;
  painel_exame_nome?: string;
  tipo_exame: string;
  categoria_exame?: string;
  preparo?: string;
  prioridade: string;
  status: string;
  resultado?: string;
  valor_referencia?: string;
  unidade?: string;
  observacoes: string;
  valor?: number;
  laudo_id?: number | null;
  data_solicitacao?: string;
  data_resultado?: string;
  visualizado_portal_em?: string | null;
  anexos_resultado?: Anexo[];
  /** Marcacao explicita de exclusao. Omitir um exame do payload nao apaga nada. */
  _destroy?: boolean;
  /** Identificador local estavel para exames ainda nao persistidos (nunca enviado ao backend). */
  _localId?: string;
};

export type CatalogoExame = {
  id: number;
  codigo: string;
  nome: string;
  categoria: string;
  subcategoria: string;
  especie_alvo: string;
  prioridade_padrao: string;
  valor_padrao: number;
  preparo: string;
  observacoes_padrao: string;
  sinonimos: string[];
  ativo: number;
  customizado?: boolean;
};

export type CatalogoExameCustomPayload = {
  nome: string;
  categoria: string;
  subcategoria: string;
  especie_alvo: string;
  prioridade_padrao: string;
  valor_padrao: number;
  preparo: string;
  observacoes_padrao: string;
  sinonimos: string[];
};

type PainelExameItem = {
  catalogo_exame_id: number;
  codigo: string;
  nome: string;
  categoria: string;
  subcategoria: string;
  prioridade_padrao: string;
  valor_padrao: number;
  preparo: string;
  observacoes_padrao: string;
  ordem: number;
};

export type PainelExame = {
  id: number;
  codigo: string;
  nome: string;
  categoria: string;
  especie_alvo: string;
  observacoes: string;
  ativo: number;
  itens: PainelExameItem[];
};

export type WorkspacePainel = "consulta" | "exames" | "prescricao" | "documentos" | "bibliotecas";
export type ConsultaEditorEtapa = "anamnese" | "diagnostico" | "plano";
export type PrescricaoCampoObrigatorio = "medicamento_nome" | "dose" | "frequencia" | "via" | "posologia_texto";

export type PrescricaoItem = {
  id?: number;
  _localId?: string;
  ordem?: number;
  medicamento_id?: number | null;
  medicamento_nome: string;
  apresentacao_selecionada: string;
  dose: string;
  frequencia: string;
  duracao: string;
  via: string;
  posologia_texto?: string | null;
  instrucoes: string;
  dose_mg_kg?: string;
  peso_referencia_kg?: string;
  unidade_dose_calculo?: "mg" | "ml" | "comprimido";
  concentracao_personalizada?: string;
  historico_ajustes?: {
    id: number;
    campo: string;
    valor_anterior: string;
    valor_novo: string;
    motivo: string;
    responsavel_nome: string;
    created_at: string;
  }[];
};

export type PrescricaoCalculo = {
  medicamento: Medicamento | null;
  pesoKg: number | null;
  doseMgKg: number | null;
  doseTotalMg: number | null;
  unidade: "mg" | "ml" | "comprimido";
  concentracao: number | null;
  volumeMl: number | null;
  comprimidos: number | null;
};

export type PacienteDetalhe = {
  id?: number | null;
  nome: string;
  tutor_id?: number | null;
  tutor?: string;
  especie?: string;
  raca?: string;
  sexo?: string;
  peso_kg?: number | null;
  idade?: string;
  data_nascimento?: string | null;
  idade_informada?: string | null;
  idade_referencia?: string | null;
  idade_fonte?: string | null;
  microchip?: string;
  observacoes?: string;
};

export type TutorDetalhe = {
  id?: number | null;
  nome: string;
  identificacao_pendente?: boolean;
  telefone?: string;
  whatsapp?: string;
  email?: string;
  cpf?: string;
  cep?: string;
  endereco?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  cidade?: string;
  estado?: string;
};

export type CadastroComplementar = {
  paciente: PacienteDetalhe;
  tutor: TutorDetalhe;
};

export type PrescricaoPreset = {
  id: string;
  nome: string;
  created_at: string;
  orientacoes_gerais: string;
  retorno_dias: string;
  itens: PrescricaoItem[];
};

export type AtendimentoResumo = {
  id: number;
  paciente_id: number;
  clinica_id?: number | null;
  agendamento_id?: number | null;
  data_atendimento?: string | null;
  status: string;
  paciente_nome?: string;
  tutor_nome?: string;
  clinica_nome?: string;
  diagnostico?: string;
  queixa_principal?: string;
  total_exames?: number;
  tem_prescricao?: boolean;
  documentacao_pendencias?: string[];
};

export type Medicamento = {
  id: number;
  nome: string;
  principio_ativo: string;
  concentracao: string;
  forma_farmaceutica: string;
  categoria: string;
  classe_terapeutica: string;
  especie_alvo: string;
  dose_min_mg_kg?: number | null;
  dose_max_mg_kg?: number | null;
  dose_intervalo_horas?: number | null;
  dose_unidade: string;
  via_padrao: string;
  duracao_padrao: string;
  concentracao_mg_ml?: number | null;
  concentracao_mg_comprimido?: number | null;
  indicacoes: string;
  contraindicacoes: string;
  interacoes: string[];
  observacao_seguranca: string;
  parametrizacao_origem: string;
  parametrizado: boolean;
  observacoes: string;
  ativo: number;
};

export type MedicamentoForm = {
  id: number | null;
  nome: string;
  principio_ativo: string;
  concentracao: string;
  forma_farmaceutica: string;
  categoria: string;
  classe_terapeutica: string;
  especie_alvo: string;
  dose_min_mg_kg: string;
  dose_max_mg_kg: string;
  dose_intervalo_horas: string;
  dose_unidade: string;
  via_padrao: string;
  duracao_padrao: string;
  concentracao_mg_ml: string;
  concentracao_mg_comprimido: string;
  indicacoes: string;
  contraindicacoes: string;
  interacoes: string;
  observacao_seguranca: string;
  parametrizacao_origem: string;
  observacoes: string;
  ativo: number;
};

export type PacienteResumo = {
  id: number;
  nome: string;
  tutor?: string;
  tutor_id?: number | null;
  especie?: string;
  raca?: string;
};
export type ClinicaResumo = { id: number; nome: string };
export type ClinicalPhraseForm = {
  id?: number | null;
  secao: ClinicalFieldKey;
  titulo: string;
  texto: string;
  ordem: string;
  ativo: number;
};

export type AtendimentoForm = {
  id?: number;
  paciente_id: string;
  especie: string;
  clinica_id: string;
  cirurgiao_id?: number | null;
  anestesista_id?: number | null;
  agendamento_id: string;
  data_atendimento: string;
  status: string;
  triagem: Triagem;
  triagem_concluida: number;
  consulta_concluida: number;
  queixa_principal: string;
  anamnese: string;
  exame_fisico: string;
  dados_clinicos: string;
  diagnostico: Diagnostico;
  plano_terapeutico: string;
  retorno_recomendado: string;
  motivo_retorno: string;
  observacoes: string;
  exames: ExameSolicitacao[];
  // Qual receita do atendimento o editor de prescricao esta editando.
  // `null` = a receita do dia (sequencia 1), que segue no autosave do
  // prontuario. Com um id, o editor esta numa receita complementar e o
  // payload do atendimento deixa de carregar `prescricao`.
  prescricao_alvo_id: number | null;
  prescricao_orientacoes: string;
  prescricao_retorno_dias: string;
  prescricao_itens: PrescricaoItem[];
  evolucoes: Evolucao[];
  anexos: Anexo[];
  documentos: DocumentoAtendimento[];
};
