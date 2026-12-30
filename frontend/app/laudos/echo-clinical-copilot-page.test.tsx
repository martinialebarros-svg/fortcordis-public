import { act, render, screen, waitFor } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ClinicalEchoField, ClinicalReviewSnapshot } from "@/lib/echo-clinical-review";
import { criarQualitativaEcoLegadaVazia, derivarLegadoDeEcocardiogramaEstruturado, montarDescricaoEcocardiograma } from "@/lib/ecocardiograma-estruturado";
import NovoLaudoPage from "./novo/page";
import EditarLaudoPage from "./[id]/editar/page";

type CopilotProps = { snapshot: ClinicalReviewSnapshot; onApply: (field: ClinicalEchoField, text: string) => void };
const mocks = vi.hoisted(() => ({
  get: vi.fn(), post: vi.fn(), put: vi.fn(),
  router: { push: vi.fn(), replace: vi.fn() },
  copilot: { current: null as unknown },
}));
vi.mock("next/navigation", () => ({ useParams: () => ({ id: "906" }), useRouter: () => mocks.router }));
vi.mock("@/app/layout-dashboard", () => ({ default: ({ children }: PropsWithChildren) => <div>{children}</div> }));
vi.mock("@/lib/axios", () => ({ default: { get: mocks.get, post: mocks.post, put: mocks.put } }));
vi.mock("@/lib/clinicas", () => ({ listarTodasClinicas: vi.fn(async () => []) }));
vi.mock("@/app/laudos/components/EchoClinicalCopilot", () => ({
  default: (props: CopilotProps) => { mocks.copilot.current = props; return <p>Copiloto montado</p>; },
}));
vi.mock("@/app/laudos/components/EchoVoiceAssistant", () => ({ default: () => null }));
vi.mock("@/app/laudos/components/EcoStudyImportUploader", () => ({ default: () => null }));
vi.mock("@/app/laudos/components/XmlUploader", () => ({ default: () => null }));
vi.mock("@/app/laudos/components/ImageHeaderUploader", () => ({ default: () => null }));
vi.mock("@/app/laudos/components/ImageUploader", () => ({ default: () => null }));
vi.mock("@/app/laudos/components/ImagePreviewModal", () => ({ default: () => null }));
vi.mock("@/app/laudos/components/EcocardiogramaEstruturadoEditor", () => ({ default: () => null }));
vi.mock("@/app/laudos/components/EcocardiogramaEstruturadoBiblioteca", () => ({ default: () => null }));
vi.mock("@/app/laudos/components/EchoUnitReview", () => ({ default: () => null }));
vi.mock("@/app/laudos/components/ReferenciaComparison", () => ({ ReferenciaComparison: () => null }));

const copilot = () => mocks.copilot.current as CopilotProps;
const patient = { id: 901, nome: "PACIENTE SINTÉTICO", especie: "Canina", tutor: "TUTOR TESTE", peso_kg: 10 };
const structured = (textos: Record<string, string>) => ({
  versao: 1 as const, modo: "teste" as const, usar_no_laudo: true, preset_id: null, preset_label: "",
  updated_at: "2026-12-18", preset_textos: {}, textos,
});

async function openPage(mode: "novo" | "editar", report: Record<string, unknown> = {}) {
  mocks.get.mockImplementation(async (url: string) => {
    if (url.startsWith("/laudos/editor-drafts/")) throw { response: { status: 404 } };
    if (url === "/pacientes/901") return { data: patient };
    if (url === "/laudos/906") return { data: {
      id: 906, editor_revision: "echo-v1:" + "a".repeat(64), tipo: "ecocardiograma", paciente_id: 901,
      paciente: patient, titulo: "LAUDO TESTE", status: "Rascunho", diagnostico: "Conclusão salva.",
      medidas: {}, descricao: "", imagens: [], ...report,
    } };
    if (url === "/portal/parceiros/veterinarios/opcoes") return { data: { items: [] } };
    throw new Error(`GET não previsto: ${url}`);
  });
  window.history.replaceState(null, "", mode === "novo" ? "/laudos/novo?paciente_id=901" : "/laudos/906/editar");
  render(mode === "novo" ? <NovoLaudoPage /> : <EditarLaudoPage />);
  await screen.findByDisplayValue(patient.nome);
  await waitFor(() => expect(copilot().snapshot.exam_context.species).toBe("Canina"));
  // O editor descarta onApply enquanto a consulta do rascunho (GET editor-drafts)
  // nao termina. "Salvar rascunho" so habilita quando o rascunho deixa de bloquear
  // a edicao: sem esperar por ele, um CI lento aplica antes e o teste fica instavel.
  await waitFor(() => expect(screen.getByRole("button", { name: "Salvar rascunho" })).toBeEnabled());
  if (mode === "editar") await waitFor(() => expect(copilot().snapshot.current_fields.conclusao).toBe("Conclusão salva."));
}

describe("copiloto clínico nos editores reais", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.copilot.current = null;
    localStorage.clear(); sessionStorage.clear();
    localStorage.setItem("token", "synthetic-token");
    localStorage.setItem("user", JSON.stringify({ id: 7 }));
    mocks.put.mockImplementation(async (url, body) => ({ data: {
      draft_id: url.split("/").at(-1), revision: body.expected_revision + 1,
      context_key: body.context_key, snapshot: body.snapshot, updated_at: "2026-12-18T10:00:00Z",
    } }));
  });
  afterEach(() => { localStorage.clear(); window.history.replaceState(null, "", "/"); });

  it("no laudo novo envia retrato sem identidade e aplica um único campo", async () => {
    await openPage("novo");
    expect(JSON.stringify(copilot().snapshot)).not.toMatch(/SINTÉTICO|TUTOR/);
    expect(copilot().snapshot.report_context.structured_active).toBe(true);
    act(() => copilot().onApply("valva_mitral", "Texto revisado da mitral."));
    await waitFor(() => expect(copilot().snapshot.current_fields.valva_mitral).toBe("Texto revisado da mitral."));
    expect(Object.entries(copilot().snapshot.current_fields).filter(([, text]) => text).map(([key]) => key)).toEqual(["valva_mitral"]);
    expect(mocks.post).not.toHaveBeenCalled();
  });

  it("na edição estruturada aplica o campo e preserva os demais", async () => {
    const saved = structured({ valva_mitral: "Mitral salva.", valva_aortica: "Aórtica salva.", conclusao: "Conclusão salva." });
    await openPage("editar", { ecocardiograma_estruturado: saved,
      descricao: montarDescricaoEcocardiograma({}, derivarLegadoDeEcocardiogramaEstruturado(saved).qualitativa) });
    expect(copilot().snapshot.report_context.structured_active).toBe(true);
    act(() => copilot().onApply("conclusao", "Conclusão revisada."));
    await waitFor(() => expect(copilot().snapshot.current_fields.conclusao).toBe("Conclusão revisada."));
    act(() => copilot().onApply("valva_mitral", "Mitral revisada."));
    await waitFor(() => expect(copilot().snapshot.current_fields).toEqual({
      valva_mitral: "Mitral revisada.", valva_aortica: "Aórtica salva.", conclusao: "Conclusão revisada.",
    }));
    expect(copilot().snapshot.report_context.descriptive_text).toContain("Mitral revisada.");
    expect(mocks.post).not.toHaveBeenCalled();
  });

  it("na edição legada só aceita conclusão e não toca na descrição", async () => {
    await openPage("editar", { descricao: montarDescricaoEcocardiograma({}, { ...criarQualitativaEcoLegadaVazia(), valvas: "Valvas legadas." }) });
    expect(copilot().snapshot.report_context.structured_active).toBe(false);
    act(() => copilot().onApply("valva_mitral", "Não deve entrar."));
    act(() => copilot().onApply("conclusao", "Conclusão revisada."));
    await waitFor(() => expect(copilot().snapshot.current_fields.conclusao).toBe("Conclusão revisada."));
    expect(copilot().snapshot.report_context.descriptive_text).toContain("Valvas legadas.");
    expect(JSON.stringify(copilot().snapshot)).not.toContain("Não deve entrar.");
  });

  it("preserva a descrição oficial que diverge do estruturado salvo", async () => {
    await openPage("editar", {
      descricao: montarDescricaoEcocardiograma({}, { ...criarQualitativaEcoLegadaVazia(), valvas: "Texto oficial divergente." }),
      ecocardiograma_estruturado: structured({ valva_mitral: "Texto estruturado antigo.", conclusao: "Conclusão salva." }),
    });
    expect(copilot().snapshot.report_context.descriptive_text).toContain("Texto oficial divergente.");
    expect(copilot().snapshot.report_context.structured_active).toBe(false);
    act(() => copilot().onApply("valva_mitral", "Não deve entrar."));
    expect(copilot().snapshot.report_context.descriptive_text).toContain("Texto oficial divergente.");
    act(() => copilot().onApply("conclusao", "Conclusão revisada."));
    await waitFor(() => expect(copilot().snapshot.current_fields.conclusao).toBe("Conclusão revisada."));
    expect(copilot().snapshot.report_context.descriptive_text).toContain("Texto oficial divergente.");
  });
});
