import { fireEvent, render, screen, within } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import NovoLaudoPage from "./novo/page";
import EditarLaudoPage from "./[id]/editar/page";

const mocks = vi.hoisted(() => ({
  get: vi.fn(), post: vi.fn(), put: vi.fn(), bank: vi.fn(),
  apply: vi.fn(), update: vi.fn(), create: vi.fn(), save: vi.fn(), remove: vi.fn(),
  router: { push: vi.fn(), replace: vi.fn() },
}));
vi.mock("next/navigation", () => ({ useParams: () => ({ id: "905" }), useRouter: () => mocks.router }));
vi.mock("@/app/layout-dashboard", () => ({ default: ({ children }: PropsWithChildren) => <div>{children}</div> }));
vi.mock("@/lib/axios", () => ({ default: { get: mocks.get, post: mocks.post, put: mocks.put } }));
vi.mock("@/lib/clinicas", () => ({ listarTodasClinicas: vi.fn(async () => []) }));
vi.mock("@/lib/frases-ecocardiograma-estruturado-teste-api", () => ({
  carregarBancoEcoEstruturadoTeste: mocks.bank,
  aplicarPresetEcoEstruturadoTeste: mocks.apply,
  atualizarFraseEcoEstruturadoTeste: mocks.update,
  criarFraseEcoEstruturadoTeste: mocks.create,
  salvarPresetEcoEstruturadoTeste: mocks.save,
  excluirPresetEcoEstruturadoTeste: mocks.remove,
}));
vi.mock("@/app/laudos/components/EchoVoiceAssistant", () => ({ default: () => null }));
vi.mock("@/app/laudos/components/EcoStudyImportUploader", () => ({ default: () => null }));
vi.mock("@/app/laudos/components/XmlUploader", () => ({ default: () => null }));
vi.mock("@/app/laudos/components/ImageHeaderUploader", () => ({ default: () => null }));
vi.mock("@/app/laudos/components/ImageUploader", () => ({ default: () => <p>Imagens sintéticas</p> }));
vi.mock("@/app/laudos/components/ImagePreviewModal", () => ({ default: () => null }));
vi.mock("@/app/laudos/components/EcocardiogramaEstruturadoBiblioteca", () => ({ default: () => null }));
vi.mock("@/app/laudos/components/EchoUnitReview", () => ({ default: () => null }));
vi.mock("@/app/laudos/components/ReferenciaComparison", () => ({ ReferenciaComparison: () => null }));

const normal = "Texto normal de teste.";
const altered = "Texto alterado de teste.";
const conclusion = "Conclusão inicial de teste.";
const reviewed = "Conclusão revisada manualmente para teste.";
const bank = {
  version: "1", mode: "teste", last_updated: "2026-12-18",
  aspectos: [
    { key: "valva_mitral", label: "Valva mitral", placeholder: "Texto da mitral", ordem: 1,
      frases: [
        { id: 1, titulo: "Normal de teste", texto: normal, ativo: 1 },
        { id: 3, titulo: "Alteração de teste", texto: altered, ativo: 1 },
      ] },
    { key: "conclusao", label: "Conclusao", placeholder: "Texto da conclusão", ordem: 2,
      frases: [
        { id: 170, titulo: "Conclusão A", texto: conclusion, ativo: 1 },
        { id: 181, titulo: "Conclusão B", texto: "Outra conclusão de teste.", ativo: 1 },
      ] },
  ],
  presets: [{ id: 7, label: "Preset de teste", selecoes: [
    { aspecto: "valva_mitral", frase_id: 1 }, { aspecto: "conclusao", frase_id: 170 },
  ] }],
};

async function openPage(mode: "novo" | "editar") {
  const patient = { id: 901, nome: "PACIENTE SINTÉTICO", especie: "Canina", tutor: "TUTOR TESTE", peso_kg: 10 };
  mocks.get.mockImplementation(async (url: string) => {
    if (url.startsWith("/laudos/editor-drafts/")) throw { response: { status: 404 } };
    if (url === "/pacientes/901") return { data: patient };
    if (url === "/laudos/905") return { data: {
      id: 905, editor_revision: "echo-v1:" + "a".repeat(64), tipo: "ecocardiograma",
      paciente_id: 901, paciente: patient, titulo: "LAUDO TESTE", status: "Rascunho",
      diagnostico: conclusion, medidas: {}, descricao: "", imagens: [],
      ecocardiograma_estruturado: { versao: 1, modo: "teste", usar_no_laudo: true,
        preset_id: 7, preset_label: "Preset de teste", updated_at: "2026-12-18",
        preset_textos: { valva_mitral: normal, conclusao: conclusion },
        textos: { valva_mitral: normal, conclusao: conclusion } },
    } };
    if (url === "/portal/parceiros/veterinarios/opcoes") return { data: { items: [] } };
    throw new Error(`GET não previsto: ${url}`);
  });
  window.history.replaceState(null, "", mode === "novo" ? "/laudos/novo?paciente_id=901" : "/laudos/905/editar");
  const view = render(mode === "novo" ? <NovoLaudoPage /> : <EditarLaudoPage />);
  await screen.findByDisplayValue(patient.nome);
  const nav = within(screen.getByRole("tablist", { name: "Seções do laudo" }));
  const qualitative = nav.getByRole("button", { name: "Qualitativa" });
  const images = nav.getByRole("button", { name: "Imagens" });
  expect(mocks.bank).not.toHaveBeenCalled();
  fireEvent.click(qualitative);
  fireEvent.click(await screen.findByRole("button", { name: "Combinar achados" }));
  return { ...view, qualitative, images };
}

describe.each(["novo", "editar"] as const)("%s: persistência da aba qualitativa", (mode) => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear(); sessionStorage.clear();
    localStorage.setItem("token", "synthetic-token");
    localStorage.setItem("user", JSON.stringify({ id: 7 }));
    mocks.bank.mockResolvedValue(bank);
    mocks.put.mockImplementation(async (url, body) => ({ data: {
      draft_id: url.split("/").at(-1), revision: body.expected_revision + 1,
      context_key: body.context_key, snapshot: body.snapshot, updated_at: "2026-12-18T10:00:00Z",
    } }));
  });
  afterEach(() => { localStorage.clear(); window.history.replaceState(null, "", "/"); });

  it("preserva IDs, textos, composição, formato e revisão ao visitar Imagens", async () => {
    const { images, qualitative } = await openPage(mode);
    fireEvent.change(screen.getByLabelText("Escolher frase para Valva mitral"), { target: { value: "3" } });
    // Coincidir com o texto de outra frase não deve mudar o ID que será atualizado no banco.
    fireEvent.change(screen.getByPlaceholderText("Texto da mitral"), { target: { value: normal } });
    fireEvent.click(screen.getByRole("button", { name: /frase\(s\) selecionada\(s\)|Selecionar frases para compor/ }));
    fireEvent.change(screen.getByLabelText("Buscar conclusão"), { target: { value: "Conclusão" } });
    const first = await screen.findByRole("button", { name: /Conclusão A/ });
    if (first.getAttribute("aria-pressed") !== "true") fireEvent.click(first);
    fireEvent.click(screen.getByRole("button", { name: /Conclusão B/ }));
    fireEvent.click(screen.getByRole("button", { name: "Concluir seleção" }));
    fireEvent.click(screen.getByRole("button", { name: "Em parágrafo" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Rascunho automático da conclusão" }), {
      target: { value: reviewed },
    });
    const official = (screen.getByPlaceholderText("Texto da conclusão") as HTMLTextAreaElement).value;

    for (let i = 0; i < 2; i++) {
      fireEvent.click(screen.getByRole("button", { name: "2 frase(s) selecionada(s)" }));
      expect(await screen.findByRole("dialog", { name: "Selecionar frases para compor a conclusão" })).toBeVisible();
      fireEvent.click(images);
      expect(await screen.findByText("Imagens sintéticas")).toBeVisible();
      expect(screen.queryByRole("button", { name: "Combinar achados" })).not.toBeInTheDocument();
      expect(screen.queryByRole("dialog", { name: "Selecionar frases para compor a conclusão" })).not.toBeInTheDocument();
      fireEvent.click(qualitative);
      expect(await screen.findByRole("button", { name: "Combinar achados" })).toHaveAttribute("aria-pressed", "true");
      expect(screen.getByLabelText("Escolher frase para Valva mitral")).toHaveValue("3");
      expect(screen.getByPlaceholderText("Texto da mitral")).toHaveValue(normal);
      expect(screen.getByRole("button", { name: "2 frase(s) selecionada(s)" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "2 frase(s) selecionada(s)" })).toHaveAttribute("aria-expanded", "false");
      expect(screen.getByRole("button", { name: "Em parágrafo" })).toHaveAttribute("aria-pressed", "true");
      expect(screen.getByRole("textbox", { name: "Rascunho automático da conclusão" })).toHaveValue(reviewed);
      expect(screen.getByPlaceholderText("Texto da conclusão")).toHaveValue(official);
    }
    expect(mocks.bank).toHaveBeenCalledTimes(1);
    for (const mutation of [mocks.apply, mocks.update, mocks.create, mocks.save, mocks.remove]) {
      expect(mutation).not.toHaveBeenCalled();
    }
  });

  it("preserva seleção vazia e bloqueio do rascunho desatualizado", async () => {
    const { images, qualitative } = await openPage(mode);
    fireEvent.click(screen.getByRole("button", { name: /frase\(s\) selecionada\(s\)|Selecionar frases para compor/ }));
    fireEvent.change(screen.getByLabelText("Buscar conclusão"), { target: { value: "Conclusão A" } });
    const selected = await screen.findByRole("button", { name: /Conclusão A/ });
    // No novo laudo a seleção já começa vazia; na edição, desmarcar a herdada.
    if (selected.getAttribute("aria-pressed") === "true") fireEvent.click(selected);
    fireEvent.click(screen.getByRole("button", { name: "Concluir seleção" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Rascunho automático da conclusão" }), {
      target: { value: reviewed },
    });
    fireEvent.change(screen.getByLabelText("Escolher frase para Valva mitral"), { target: { value: "3" } });
    await screen.findByText(/Os achados mudaram depois da sua edição/);
    fireEvent.click(images); fireEvent.click(qualitative);
    expect(await screen.findByRole("button", { name: "Combinar achados" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("textbox", { name: "Rascunho automático da conclusão" })).toHaveValue(reviewed);
    expect(screen.getByRole("button", { name: /Aplicar rascunho revisado/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Selecionar frases para compor" })).toBeInTheDocument();
    expect(mocks.bank).toHaveBeenCalledTimes(1);
  });

  it("inicia uma nova sessão de seleção ao desmontar o formulário", async () => {
    const first = await openPage(mode);
    fireEvent.change(screen.getByRole("textbox", { name: "Rascunho automático da conclusão" }), {
      target: { value: reviewed },
    });
    first.unmount();
    mocks.bank.mockClear();
    const second = await openPage(mode);
    expect(screen.getByRole("textbox", { name: "Rascunho automático da conclusão" })).not.toHaveValue(reviewed);
    second.unmount();
  });
});
