import {
  ATENDIMENTO_ATTACHMENT_ALLOWED_EXTENSIONS,
  ATENDIMENTO_DRAFT_KEY,
  PORTAL_EXAME_STATUS_LIBERADO,
} from "./constantes";
import type {
  Anexo,
  AtendimentoForm,
  CadastroComplementar,
  ClinicalPhraseForm,
  Diagnostico,
  DocumentoAtendimento,
  DocumentoAtendimentoForm,
  DocumentoAtendimentoTemplate,
  DocumentoTemplateForm,
  ExameFluxoStatus,
  ExameSolicitacao,
  Medicamento,
  MedicamentoForm,
  PacienteDetalhe,
  PrescricaoCalculo,
  PrescricaoCampoObrigatorio,
  PrescricaoItem,
  Triagem,
  TutorDetalhe,
} from "./tipos";
import {
  formatarCepVisual,
  formatarCpfVisual,
  formatarTelefoneVisual,
} from "@/lib/atendimento-cadastro";
import {
  getExamStateKey,
  isClearedPersistedExamEligibleForRemoval,
} from "@/lib/atendimento-form-merge";
import {
  isoToLocalInput,
  isoToOptionalLocalInput,
  localInputToOperationalIso,
  normalizePeso,
  parseDecimalInput,
} from "@/lib/atendimento-utils";
import {
  montarSnapshotDoAtendimento,
  prescricaoEntraNoPayloadDoAtendimento,
  resolverPrescricaoDoForm,
} from "@/lib/atendimento-receitas";
import { patientAgeForm } from "@/lib/paciente-idade";

export const extrairVariaveisNaoResolvidas = (texto: string): string[] =>
  Array.from(new Set((texto.match(/\{\{\s*[A-Za-z0-9_]+\s*\}\}/g) || []).map((match) => match.trim())));

const emptyPacienteDetalhe = (): PacienteDetalhe => ({
  id: null,
  nome: "",
  tutor_id: null,
  tutor: "",
  especie: "",
  raca: "",
  sexo: "",
  peso_kg: null,
  ...patientAgeForm(),
  microchip: "",
  observacoes: "",
});

const emptyTutorDetalhe = (): TutorDetalhe => ({
  id: null,
  nome: "",
  telefone: "",
  whatsapp: "",
  email: "",
  cpf: "",
  cep: "",
  endereco: "",
  numero: "",
  complemento: "",
  bairro: "",
  cidade: "",
  estado: "",
});

export const emptyCadastroComplementar = (): CadastroComplementar => ({
  paciente: emptyPacienteDetalhe(),
  tutor: emptyTutorDetalhe(),
});

export const normalizePacienteDetalhe = (item?: Partial<PacienteDetalhe> | null): PacienteDetalhe => ({
  ...emptyPacienteDetalhe(),
  ...(item || {}),
  nome: item?.nome || "",
  tutor: item?.tutor || "",
  especie: item?.especie || "",
  raca: item?.raca || "",
  sexo: item?.sexo || "",
  peso_kg: item?.peso_kg ?? null,
  idade: item?.idade || "",
  data_nascimento: item?.data_nascimento || "",
  microchip: item?.microchip || "",
  observacoes: item?.observacoes || "",
});

export const normalizeTutorDetalhe = (item?: Partial<TutorDetalhe> | null): TutorDetalhe => ({
  ...emptyTutorDetalhe(),
  ...(item || {}),
  nome: item?.nome || "",
  telefone: formatarTelefoneVisual(item?.telefone || ""),
  whatsapp: formatarTelefoneVisual(item?.whatsapp || ""),
  email: item?.email || "",
  cpf: formatarCpfVisual(item?.cpf || ""),
  cep: formatarCepVisual(item?.cep || ""),
  endereco: item?.endereco || "",
  numero: item?.numero || "",
  complemento: item?.complemento || "",
  bairro: item?.bairro || "",
  cidade: item?.cidade || "",
  estado: item?.estado || "",
});

export const readLocalPresets = <T,>(storageKey: string): T[] => {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const persistLocalPresets = (storageKey: string, value: unknown) => {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(storageKey, JSON.stringify(value));
};

let exameLocalIdCounter = 0;
export const gerarItemLocalId = (): string => {
  exameLocalIdCounter += 1;
  return `exame-local-${Date.now()}-${exameLocalIdCounter}`;
};

/** Chave estavel para os mapas de estado e para o React: `_localId` nao muda
 * quando o primeiro autosave devolve o id do banco, evitando remontar o input
 * e interromper foco/cursor durante a digitacao. */
export const getExameStateKey = getExamStateKey;

export const emptyExam = (): ExameSolicitacao => ({
  catalogo_exame_id: null,
  painel_exame_id: null,
  painel_exame_nome: "",
  tipo_exame: "",
  categoria_exame: "",
  preparo: "",
  prioridade: "Rotina",
  status: "Solicitado",
  resultado: "",
  valor_referencia: "",
  unidade: "",
  observacoes: "",
  valor: 0,
  laudo_id: null,
  data_solicitacao: "",
  data_resultado: "",
  anexos_resultado: [],
  _localId: gerarItemLocalId(),
});

export const reindexarAposRemocaoDeItem = <T,>(registro: Record<number, T>, idxRemovido: number): Record<number, T> => {
  const proximo: Record<number, T> = {};
  Object.entries(registro).forEach(([chave, valor]) => {
    const numero = Number(chave);
    if (numero < idxRemovido) proximo[numero] = valor;
    else if (numero > idxRemovido) proximo[numero - 1] = valor;
  });
  return proximo;
};

export const reindexarAposInsercaoDeItem = <T,>(registro: Record<number, T>, idxInserido: number): Record<number, T> => {
  const proximo: Record<number, T> = {};
  Object.entries(registro).forEach(([chave, valor]) => {
    const numero = Number(chave);
    if (numero < idxInserido) proximo[numero] = valor;
    else proximo[numero + 1] = valor;
  });
  return proximo;
};

export const trocarIndicesAposMover = <T,>(registro: Record<number, T>, a: number, b: number): Record<number, T> => {
  const proximo = { ...registro };
  const valorA = registro[a];
  const valorB = registro[b];
  if (valorB === undefined) delete proximo[a];
  else proximo[a] = valorB;
  if (valorA === undefined) delete proximo[b];
  else proximo[b] = valorA;
  return proximo;
};

export const emptyPrescriptionItem = (): PrescricaoItem => ({
  _localId: gerarItemLocalId(),
  medicamento_id: null,
  medicamento_nome: "",
  apresentacao_selecionada: "",
  dose: "",
  frequencia: "",
  duracao: "",
  via: "Oral",
  instrucoes: "",
  dose_mg_kg: "",
  peso_referencia_kg: "",
  unidade_dose_calculo: "mg",
  concentracao_personalizada: "",
});

export const cloneHistoricalPrescriptionItem = (item: PrescricaoItem): PrescricaoItem => ({
  _localId: gerarItemLocalId(),
  medicamento_id: item.medicamento_id || null,
  medicamento_nome: item.medicamento_nome || "",
  apresentacao_selecionada: item.apresentacao_selecionada || "",
  dose: item.dose || "",
  frequencia: item.frequencia || "",
  duracao: item.duracao || "",
  via: item.via || "Oral",
  posologia_texto: item.posologia_texto ?? null,
  instrucoes: item.instrucoes || "",
  dose_mg_kg: item.dose_mg_kg || "",
  peso_referencia_kg: "",
  unidade_dose_calculo: item.unidade_dose_calculo || "mg",
  concentracao_personalizada: item.concentracao_personalizada || "",
});

export const emptyDocumentoAtendimentoForm = (): DocumentoAtendimentoForm => ({
  id: null,
  template_id: null,
  titulo: "",
  corpo: "",
  status: "rascunho",
});

export const emptyDocumentoTemplateForm = (): DocumentoTemplateForm => ({
  id: null,
  nome: "",
  tipo: "documento",
  titulo_padrao: "",
  corpo_template: "",
  ordem: "",
  ativo: 1,
});

export const hydrateDocumentoForm = (item?: Partial<DocumentoAtendimento> | null): DocumentoAtendimentoForm => ({
  versao: item?.versao,
  atendimento_id: item?.atendimento_id,
  id: item?.id ?? null,
  template_id: item?.template_id ?? null,
  titulo: item?.titulo || "",
  corpo: item?.corpo || "",
  status: item?.status || "rascunho",
});

export const hydrateDocumentoTemplateForm = (item?: Partial<DocumentoAtendimentoTemplate> | null): DocumentoTemplateForm => ({
  id: item?.id ?? null,
  nome: item?.nome || "",
  tipo: item?.tipo || "documento",
  titulo_padrao: item?.titulo_padrao || "",
  corpo_template: item?.corpo_template || "",
  ordem: item?.ordem != null ? String(item.ordem) : "",
  ativo: Number(item?.ativo ?? 1),
});

export const isPrescriptionItemEmpty = (item?: Partial<PrescricaoItem> | null) => {
  const current = item || {};
  return (
    !current.medicamento_id &&
    !(current.medicamento_nome || "").trim() &&
    !(current.dose || "").trim() &&
    !(current.frequencia || "").trim() &&
    !(current.duracao || "").trim() &&
    current.posologia_texto == null &&
    !(current.instrucoes || "").trim()
  );
};

export const hydratePrescriptionItem = (item?: Partial<PrescricaoItem> | null): PrescricaoItem => ({
  ...emptyPrescriptionItem(),
  ...(item || {}),
  medicamento_id: item?.medicamento_id ?? null,
  medicamento_nome: item?.medicamento_nome || "",
  apresentacao_selecionada: item?.apresentacao_selecionada || "",
  dose: item?.dose || "",
  frequencia: item?.frequencia || "",
  duracao: item?.duracao || "",
  via: item?.via || "Oral",
  instrucoes: item?.instrucoes || "",
  dose_mg_kg: item?.dose_mg_kg || "",
  peso_referencia_kg: item?.peso_referencia_kg || "",
  unidade_dose_calculo: item?.unidade_dose_calculo || "mg",
  concentracao_personalizada: item?.concentracao_personalizada || "",
  historico_ajustes: item?.historico_ajustes || [],
});

export const isAllowedAttachmentFilename = (filename: string) => {
  const normalized = (filename || "").trim().toLowerCase();
  return ATENDIMENTO_ATTACHMENT_ALLOWED_EXTENSIONS.some((ext) => normalized.endsWith(ext));
};

export const normalizarTokenPrescricao = (value?: string | null) =>
  (value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

export const formatarDoseTextoCalculada = (calculo: PrescricaoCalculo): string => {
  if (!calculo.doseTotalMg) return "";
  let doseTexto = `${calculo.doseTotalMg.toFixed(2)} mg por dose`;
  if (calculo.unidade === "ml" && calculo.volumeMl) {
    doseTexto = `${calculo.doseTotalMg.toFixed(2)} mg (${calculo.volumeMl.toFixed(2)} mL por dose)`;
  }
  if (calculo.unidade === "comprimido" && calculo.comprimidos) {
    doseTexto = `${calculo.doseTotalMg.toFixed(2)} mg (${calculo.comprimidos.toFixed(2)} comprimido(s) por dose)`;
  }
  return doseTexto;
};

export const classificarAlertaPrescricao = (texto: string): "alta" | "media" | "baixa" => {
  const normalized = (texto || "").toLowerCase();
  if (
    normalized.includes("contraindic") ||
    normalized.includes("toxic") ||
    normalized.includes("grave") ||
    normalized.includes("risco alto")
  ) {
    return "alta";
  }
  if (
    normalized.includes("interacao") ||
    normalized.includes("potencial") ||
    normalized.includes("monitor") ||
    normalized.includes("peso")
  ) {
    return "media";
  }
  return "baixa";
};

export const getAlertaPrescricaoClass = (gravidade: "alta" | "media" | "baixa") => {
  if (gravidade === "alta") return "border-rose-300/40 bg-rose-400/15 text-rose-50";
  if (gravidade === "media") return "border-amber-300/40 bg-amber-400/15 text-amber-100";
  return "border-sky-300/30 bg-sky-400/10 text-sky-100";
};

export const formatarOrigemMedicamento = (origem?: string | null) => {
  const normalized = (origem || "").trim().toLowerCase();
  if (!normalized || normalized === "manual") return "Manual";
  if (normalized === "vetsmart_html") return "HTML Vetsmart";
  if (normalized === "starter" || normalized === "seed") return "Base inicial";
  return origem || "Manual";
};

export const calcularDosePrescricaoItem = (
  item: PrescricaoItem,
  medicamento: Medicamento | null,
  pesoClinico: number | null
): PrescricaoCalculo => {
  const pesoKg = parseDecimalInput(item.peso_referencia_kg) ?? normalizePeso(pesoClinico);
  const doseMgKg = parseDecimalInput(item.dose_mg_kg) ?? medicamento?.dose_max_mg_kg ?? medicamento?.dose_min_mg_kg ?? null;
  const unidade = item.unidade_dose_calculo || (medicamento?.concentracao_mg_ml ? "ml" : medicamento?.concentracao_mg_comprimido ? "comprimido" : "mg");
  const concentracao = unidade === "ml"
    ? parseDecimalInput(item.concentracao_personalizada) ?? medicamento?.concentracao_mg_ml ?? null
    : unidade === "comprimido"
      ? parseDecimalInput(item.concentracao_personalizada) ?? medicamento?.concentracao_mg_comprimido ?? null
      : null;
  const doseTotalMg = pesoKg && doseMgKg ? Number((pesoKg * doseMgKg).toFixed(3)) : null;
  const volumeMl = unidade === "ml" && doseTotalMg && concentracao ? Number((doseTotalMg / concentracao).toFixed(3)) : null;
  const comprimidos =
    unidade === "comprimido" && doseTotalMg && concentracao
      ? Number((doseTotalMg / concentracao).toFixed(3))
      : null;

  return {
    medicamento,
    pesoKg,
    doseMgKg,
    doseTotalMg,
    unidade,
    concentracao,
    volumeMl,
    comprimidos,
  };
};

export const validarItensPrescricao = (itens: PrescricaoItem[]) => {
  const errors: Record<number, Partial<Record<PrescricaoCampoObrigatorio, string>>> = {};
  let total = 0;

  itens.forEach((item, index) => {
    const ativo = Boolean(item.medicamento_id || item.medicamento_nome.trim() || item.posologia_texto?.trim());
    if (!ativo) return;

    const itemErrors: Partial<Record<PrescricaoCampoObrigatorio, string>> = {};
    if (!(item.medicamento_nome || "").trim()) itemErrors.medicamento_nome = "Informe o medicamento.";
    if (item.posologia_texto != null) {
      if (!item.posologia_texto.trim()) itemErrors.posologia_texto = "Informe a posologia em texto corrido.";
    } else {
      if (!(item.dose || "").trim()) itemErrors.dose = "Informe a dose.";
      if (!(item.frequencia || "").trim()) itemErrors.frequencia = "Informe a frequencia.";
      if (!(item.via || "").trim()) itemErrors.via = "Informe a via.";
    }

    if (Object.keys(itemErrors).length > 0) {
      errors[index] = itemErrors;
      total += Object.keys(itemErrors).length;
    }
  });

  return { total, errors };
};

export const isExamePortalLiberado = (exame: ExameSolicitacao): boolean =>
  (exame.status || "").trim().toLowerCase() === PORTAL_EXAME_STATUS_LIBERADO.toLowerCase();

export const exameTemPdfAnexado = (anexos: Anexo[]): boolean =>
  anexos.some((anexo) => {
    const mime = (anexo.mime_type || "").trim().toLowerCase();
    const nome = (anexo.nome_original || anexo.url || "").trim().toLowerCase();
    return mime === "application/pdf" || nome.endsWith(".pdf");
  });

export const resolveExamFlowStatus = (exame: ExameSolicitacao, anexosCount: number): ExameFluxoStatus => {
  if (isExamePortalLiberado(exame)) return "liberado_portal";
  if ((exame.resultado || "").trim()) return "interpretado";
  if (anexosCount > 0) return "arquivo_anexado";
  return "aguardando_arquivo";
};

const emptyTriagem = (): Triagem => ({
  peso: null,
  temperatura: null,
  frequencia_cardiaca: null,
  frequencia_respiratoria: null,
  pressao_arterial: "",
  saturacao_oxigenio: null,
  escore_condicion_corpo: null,
  mucosas: "",
  hidratacao: "",
  triagem_observacoes: "",
});

const emptyDiagnostico = (): Diagnostico => ({
  diagnostico_principal: "",
  diagnostico_secundario: "",
  diagnostico_diferencial: "",
  prognostico: "",
});

export const emptyForm = (): AtendimentoForm => ({
  paciente_id: "",
  especie: "",
  clinica_id: "",
  agendamento_id: "",
  data_atendimento: isoToLocalInput(),
  status: "Triagem",
  triagem: emptyTriagem(),
  triagem_concluida: 0,
  consulta_concluida: 0,
  queixa_principal: "",
  anamnese: "",
  exame_fisico: "",
  dados_clinicos: "",
  diagnostico: emptyDiagnostico(),
  plano_terapeutico: "",
  retorno_recomendado: "",
  motivo_retorno: "",
  observacoes: "",
  exames: [emptyExam()],
  prescricao_alvo_id: null,
  prescricao_orientacoes: "",
  prescricao_retorno_dias: "",
  prescricao_itens: [emptyPrescriptionItem()],
  evolucoes: [],
  anexos: [],
  documentos: [],
});

export const hasEncounterContent = (form: AtendimentoForm) =>
  Boolean(
    form.queixa_principal.trim() ||
      form.anamnese.trim() ||
      form.exame_fisico.trim() ||
      form.dados_clinicos.trim() ||
      form.diagnostico.diagnostico_principal.trim() ||
      form.diagnostico.diagnostico_secundario.trim() ||
      form.diagnostico.diagnostico_diferencial.trim() ||
      form.plano_terapeutico.trim() ||
      form.retorno_recomendado.trim() ||
      form.motivo_retorno.trim() ||
      form.observacoes.trim() ||
      form.triagem.peso != null ||
      form.triagem.temperatura != null ||
      form.triagem.pressao_arterial.trim() ||
      form.exames.some((item) => (item.tipo_exame || "").trim()) ||
      form.prescricao_itens.some((item) => item.medicamento_id || (item.medicamento_nome || "").trim())
  );

export const emptyClinicalPhraseForm = (): ClinicalPhraseForm => ({
  secao: "anamnese",
  titulo: "",
  texto: "",
  ordem: "",
  ativo: 1,
});

export const emptyMedicationForm = (): MedicamentoForm => ({
  id: null,
  nome: "",
  principio_ativo: "",
  concentracao: "",
  forma_farmaceutica: "",
  categoria: "Cardiologia",
  classe_terapeutica: "",
  especie_alvo: "Canina,Felina",
  dose_min_mg_kg: "",
  dose_max_mg_kg: "",
  dose_intervalo_horas: "",
  dose_unidade: "mg/kg",
  via_padrao: "",
  duracao_padrao: "",
  concentracao_mg_ml: "",
  concentracao_mg_comprimido: "",
  indicacoes: "",
  contraindicacoes: "",
  interacoes: "",
  observacao_seguranca: "",
  parametrizacao_origem: "manual",
  observacoes: "",
  ativo: 1,
});

export const hydrateMedicationForm = (item?: Partial<Medicamento> | null): MedicamentoForm => ({
  ...emptyMedicationForm(),
  id: item?.id ?? null,
  nome: item?.nome || "",
  principio_ativo: item?.principio_ativo || "",
  concentracao: item?.concentracao || "",
  forma_farmaceutica: item?.forma_farmaceutica || "",
  categoria: item?.categoria || "Cardiologia",
  classe_terapeutica: item?.classe_terapeutica || "",
  especie_alvo: item?.especie_alvo || "Canina,Felina",
  dose_min_mg_kg: item?.dose_min_mg_kg != null ? String(item.dose_min_mg_kg) : "",
  dose_max_mg_kg: item?.dose_max_mg_kg != null ? String(item.dose_max_mg_kg) : "",
  dose_intervalo_horas: item?.dose_intervalo_horas != null ? String(item.dose_intervalo_horas) : "",
  dose_unidade: item?.dose_unidade || "mg/kg",
  via_padrao: item?.via_padrao || "",
  duracao_padrao: item?.duracao_padrao || "",
  concentracao_mg_ml: item?.concentracao_mg_ml != null ? String(item.concentracao_mg_ml) : "",
  concentracao_mg_comprimido: item?.concentracao_mg_comprimido != null ? String(item.concentracao_mg_comprimido) : "",
  indicacoes: item?.indicacoes || "",
  contraindicacoes: item?.contraindicacoes || "",
  interacoes: Array.isArray(item?.interacoes) ? item?.interacoes.join("\n") : "",
  observacao_seguranca: item?.observacao_seguranca || "",
  parametrizacao_origem: item?.parametrizacao_origem || "manual",
  observacoes: item?.observacoes || "",
  ativo: Number(item?.ativo ?? 1),
});

const hydrateExam = (item: any): ExameSolicitacao => ({
  ...emptyExam(),
  ...(item || {}),
  resultado: item?.resultado || "",
  valor_referencia: item?.valor_referencia || "",
  unidade: item?.unidade || "",
  data_solicitacao: item?.data_solicitacao || "",
  data_resultado: isoToOptionalLocalInput(item?.data_resultado),
  anexos_resultado: item?.anexos_resultado || [],
});

/** Chave do backup local pos-primeiro-save: por atendimento_id, distinta da
 * chave global usada antes do primeiro save (ATENDIMENTO_DRAFT_KEY), para
 * nao misturar rascunhos de atendimentos diferentes ja persistidos. */
export const getAtendimentoDraftBackupKey = (atendimentoId: number | string) =>
  `${ATENDIMENTO_DRAFT_KEY}:${atendimentoId}`;

export const getAtendimentoRecoveryKey = (atendimentoId: number | string) => `${getAtendimentoDraftBackupKey(atendimentoId)}:recovery`;

export const hydrateFormFromDetail = (d: any, alvoId?: number | null): AtendimentoForm => {
  const { prescricao: prescricaoDoForm, alvoId: alvoResolvido } = resolverPrescricaoDoForm(d, alvoId);
  return {
  id: d.id,
  paciente_id: String(d.paciente_id || ""),
  especie: d.especie || "",
  clinica_id: d.clinica_id ? String(d.clinica_id) : "",
  agendamento_id: d.agendamento_id ? String(d.agendamento_id) : "",
  data_atendimento: isoToLocalInput(d.data_atendimento),
  status: d.status || "Triagem",
  triagem: {
    peso: d.triagem?.peso ?? null,
    temperatura: d.triagem?.temperatura ?? null,
    frequencia_cardiaca: d.triagem?.frequencia_cardiaca ?? null,
    frequencia_respiratoria: d.triagem?.frequencia_respiratoria ?? null,
    pressao_arterial: d.triagem?.pressao_arterial || "",
    saturacao_oxigenio: d.triagem?.saturacao_oxigenio ?? null,
    escore_condicion_corpo: d.triagem?.escore_condicion_corpo ?? null,
    mucosas: d.triagem?.mucosas || "",
    hidratacao: d.triagem?.hidratacao || "",
    triagem_observacoes: d.triagem?.triagem_observacoes || "",
  },
  triagem_concluida: d.triagem_concluida || 0,
  consulta_concluida: d.consulta_concluida || 0,
  queixa_principal: d.queixa_principal || "",
  anamnese: d.anamnese || "",
  exame_fisico: d.exame_fisico || "",
  dados_clinicos: d.dados_clinicos || "",
  diagnostico: {
    diagnostico_principal: d.diagnostico_principal || "",
    diagnostico_secundario: d.diagnostico_secundario || "",
    diagnostico_diferencial: d.diagnostico_diferencial || "",
    prognostico: d.prognostico || "",
  },
  plano_terapeutico: d.plano_terapeutico || "",
  retorno_recomendado: d.retorno_recomendado || "",
  motivo_retorno: d.motivo_retorno || "",
  observacoes: d.observacoes || "",
  exames: d.exames?.length ? d.exames.map((item: any) => hydrateExam(item)) : [emptyExam()],
  prescricao_alvo_id: alvoResolvido,
  prescricao_orientacoes: prescricaoDoForm?.orientacoes_gerais || "",
  prescricao_retorno_dias: prescricaoDoForm?.retorno_dias ? String(prescricaoDoForm.retorno_dias) : "",
  prescricao_itens: prescricaoDoForm?.itens?.length
    ? prescricaoDoForm.itens.map(hydratePrescriptionItem)
    : [emptyPrescriptionItem()],
  evolucoes: d.evolucoes || [],
  anexos: d.anexos || [],
  documentos: d.documentos || [],
  };
};

export const sanitizeDraftForm = (raw: Partial<AtendimentoForm> | null | undefined): AtendimentoForm => ({
  ...emptyForm(),
  ...raw,
  data_atendimento: raw?.data_atendimento || isoToLocalInput(),
  triagem: {
    ...emptyTriagem(),
    ...(raw?.triagem || {}),
  },
  diagnostico: {
    ...emptyDiagnostico(),
    ...(raw?.diagnostico || {}),
  },
  exames: raw?.exames?.length ? raw.exames.map((item) => ({ ...emptyExam(), ...item })) : [emptyExam()],
  prescricao_itens: raw?.prescricao_itens?.length ? raw.prescricao_itens.map(hydratePrescriptionItem) : [emptyPrescriptionItem()],
  evolucoes: raw?.evolucoes || [],
  anexos: raw?.anexos || [],
  documentos: raw?.documentos || [],
});

export const buildAtendimentoPayload = (form: AtendimentoForm) => {
  return {
    paciente_id: Number(form.paciente_id),
    clinica_id: form.clinica_id ? Number(form.clinica_id) : null,
    // `agendamento_id` so entra no payload quando ha valor. Enviar `null` num
    // PUT parcial desvincularia o prontuario da Agenda em qualquer hidratacao
    // incompleta do formulario; desvincular e acao explicita, nao autosave.
    ...(form.agendamento_id ? { agendamento_id: Number(form.agendamento_id) } : {}),
    data_atendimento: localInputToOperationalIso(form.data_atendimento),
    status: form.status,
    triagem: form.triagem,
    triagem_concluida: form.triagem_concluida,
    consulta_concluida: form.consulta_concluida,
    queixa_principal: form.queixa_principal,
    anamnese: form.anamnese,
    exame_fisico: form.exame_fisico,
    dados_clinicos: form.dados_clinicos,
    diagnostico: form.diagnostico,
    plano_terapeutico: form.plano_terapeutico,
    retorno_recomendado: form.retorno_recomendado,
    motivo_retorno: form.motivo_retorno,
    observacoes: form.observacoes,
    exames: form.exames
      // Exame marcado para exclusao vai como `_destroy`. Uma solicitacao manual
      // persistida que o usuario limpou por completo tambem vira exclusao
      // explicita; cards novos vazios continuam fora do payload.
      .filter(
        (item) =>
          item._destroy ||
          isClearedPersistedExamEligibleForRemoval(item) ||
          (item.tipo_exame || "").trim()
      )
      .map((item) => {
        if (item._destroy || isClearedPersistedExamEligibleForRemoval(item)) {
          return { id: item.id, _destroy: true };
        }
        return {
          id: item.id,
          catalogo_exame_id: item.catalogo_exame_id || null,
          painel_exame_id: item.painel_exame_id || null,
          painel_exame_nome: item.painel_exame_nome || "",
          tipo_exame: item.tipo_exame,
          categoria_exame: item.categoria_exame || "",
          preparo: item.preparo || "",
          prioridade: item.prioridade,
          // O backend deriva o status e preserva a liberacao no portal.
          status: item.status,
          resultado: item.resultado || "",
          valor_referencia: item.valor_referencia || "",
          unidade: item.unidade || "",
          observacoes: item.observacoes || "",
          valor: Number(item.valor || 0),
          laudo_id: item.laudo_id || null,
          data_resultado: localInputToOperationalIso(item.data_resultado),
        };
      }),
    // Com uma receita complementar aberta no editor, `prescricao` sai do
    // payload: o backend so sincroniza a receita do dia por esta rota, e
    // enviar o conteudo da complementar aqui sobrescreveria a receita que ja
    // foi entregue ao tutor. A complementar tem endpoint proprio.
    ...(prescricaoEntraNoPayloadDoAtendimento(form) ? { prescricao: buildPrescricaoPayload(form) } : {}),
  };
};

// O servidor aplica str.strip() no nome do medicamento. Use o mesmo conjunto
// de espaços ao salvar e comparar a receita para reconhecer a versão gravada.
const espacosNoNomeDoMedicamento = new RegExp("[\\p{White_Space}\\u001c-\\u001f]+", "gu");

const normalizarNomeDoMedicamento = (nome: string) =>
  nome.replace(espacosNoNomeDoMedicamento, (trecho, inicio: number) =>
    inicio === 0 || inicio + trecho.length === nome.length ? "" : trecho
  );

export const buildPrescricaoPayload = (form: AtendimentoForm) => ({
      orientacoes_gerais: form.prescricao_orientacoes,
      retorno_dias: form.prescricao_retorno_dias ? Number(form.prescricao_retorno_dias) : null,
      itens: form.prescricao_itens
        .map((item, index) => ({
          id: item.id,
          medicamento_id: item.medicamento_id,
          medicamento_nome: normalizarNomeDoMedicamento(item.medicamento_nome || ""),
          apresentacao_selecionada: item.apresentacao_selecionada,
          dose: item.dose,
          frequencia: item.frequencia,
          duracao: item.duracao,
          via: item.via,
          posologia_texto: item.posologia_texto ?? null,
          instrucoes: item.instrucoes,
          ordem: index,
          dose_mg_kg: item.dose_mg_kg || "",
          peso_referencia_kg: item.peso_referencia_kg || "",
          unidade_dose_calculo: item.unidade_dose_calculo || "mg",
          concentracao_personalizada: item.concentracao_personalizada || "",
        }))
        .filter((item) => item.medicamento_id || (item.medicamento_nome || "").trim()),
});

/**
 * Snapshot para deteccao de alteracao do autosave.
 *
 * A receita entra aqui SEMPRE, inclusive quando sai do payload do atendimento
 * por haver uma complementar aberta no editor. Sao coisas diferentes: o
 * payload define o que vai para `PUT /atendimentos/{id}`, o snapshot define se
 * ha algo a salvar. Sem a receita no snapshot, editar uma complementar nao
 * muda nada comparavel e o autosave nunca dispara - o texto so seria gravado
 * num salvamento manual.
 */
export const serializeAtendimentoSnapshot = (form: AtendimentoForm) =>
  montarSnapshotDoAtendimento(buildAtendimentoPayload(form), form, buildPrescricaoPayload(form));
