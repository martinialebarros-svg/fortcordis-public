import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ClinicalReview, ClinicalReviewSnapshot } from "@/lib/echo-clinical-review";
import EchoClinicalCopilot from "./EchoClinicalCopilot";

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock("@/lib/axios", () => ({ default: api }));

const snapshot: ClinicalReviewSnapshot = {
  exam_context: { species: "Canina", breed: "SRD", age: "8 anos", weight_kg: 7 },
  exam_date: "2026-10-02", current_measurements: { AE_Ao: "1.8" },
  current_fields: { conclusao: "Texto atual do veterinário." },
  report_context: { structured_active: true, descriptive_text: "", clinical_history: "", observations: "", heart_rate: "120", rhythm: "Regular", exam_condition: "Alerta" },
};
const review: ClinicalReview = {
  request_id: "", review_id: "review-1", snapshot_hash: "hash-1", generated_at: "2026-10-02T12:00:00Z",
  summary: "Revisão disponível para avaliação clínica.",
  findings: [{ id: "finding-1", kind: "conclusion", severity: "warning", field_key: "conclusao", title: "Correlacionar achados", message: "Confirme o contexto antes de concluir.", suggested_text: "Texto proposto para revisão.", original_text: "Texto atual do veterinário.", basis: [{ field: "AE_Ao", value: "1.8" }], source_ids: ["reference-1"], evidence_note: "Os critérios exigem o conjunto de achados.", apply_allowed: true }],
  missing_information: ["História clínica a confirmar."],
  sources: [{ source_id: "reference-1", title: "Referência científica de teste", year: 2019, url: "https://doi.org/10.0000/example", doi: "10.0000/example", study_type: "Consenso", species: ["Canina"], limitations: "Não aplicar fora da população estudada.", verified_at: "2026-10-02", summary: "Referência contextual.", origin: "curated" }],
  literature: { status: "not_requested", message: "Referências selecionadas para revisão.", searched_at: null },
  limitations: ["A revisão depende dos dados fornecidos."],
};

function respond(body: { request_id: string }, overrides: Partial<ClinicalReview> = {}) {
  return { data: { ...review, ...overrides, request_id: body.request_id } };
}

beforeEach(() => {
  vi.clearAllMocks();
  api.get.mockResolvedValue({ data: { enabled: true, observation_interval_seconds: 45 } });
  api.post.mockImplementation((_url, body) => Promise.resolve(respond(body)));
});
afterEach(() => vi.useRealTimers());

describe("Copiloto clínico no editor", () => {
  it("aguarda ação, exibe evidência e fonte e aplica somente o texto revisado manualmente", async () => {
    const onApply = vi.fn();
    render(<EchoClinicalCopilot snapshot={snapshot} onApply={onApply} />);
    const button = await screen.findByRole("button", { name: "Revisar agora" });
    expect(api.post).not.toHaveBeenCalled();
    expect(screen.getByRole("checkbox", { name: /Observar alterações/ })).not.toBeChecked();
    fireEvent.click(button);
    expect(await screen.findByText(review.summary)).toBeInTheDocument();
    expect(screen.getByText("Texto atual do veterinário.")).toBeInTheDocument();
    expect(screen.getByText("AE_Ao:")).toBeInTheDocument();
    expect(screen.getByText("Os critérios exigem o conjunto de achados.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Referência científica de teste" })).toHaveAttribute("href", "https://doi.org/10.0000/example");
    expect(screen.getByText(/Não aplicar fora da população estudada/)).toBeInTheDocument();
    expect(onApply).not.toHaveBeenCalled();
    fireEvent.change(screen.getByRole("textbox", { name: /Texto sugerido:/ }), { target: { value: "Texto revisado por mim." } });
    fireEvent.click(screen.getByRole("button", { name: "Aplicar ao rascunho" }));
    expect(onApply).toHaveBeenCalledExactlyOnceWith("conclusao", "Texto revisado por mim.");
    expect(screen.getByRole("button", { name: "Aplicado ao rascunho" })).toBeDisabled();
  });

  it("avisa quando uma sugestão foi descartada, mesmo sem nenhum achado", async () => {
    const message = "Uma sugestão foi descartada por não corresponder aos dados do rascunho.";
    api.post.mockImplementation((_url, body) => Promise.resolve(respond(body, {
      findings: [], limitations: [message, "Outro limite."], discarded: [{ code: "basis_mismatch", message, field_key: "conclusao" }],
    })));
    render(<EchoClinicalCopilot snapshot={snapshot} onApply={vi.fn()} />);
    fireEvent.click(await screen.findByRole("button", { name: "Revisar agora" }));
    expect(await screen.findByText("1 sugestão não exibida")).toBeInTheDocument();
    expect(screen.getAllByText(message, { exact: false })).toHaveLength(1);
    expect(screen.getByText("Outro limite.")).toBeInTheDocument();
  });

  it("invalida a aplicação imediatamente quando o conteúdo do laudo muda", async () => {
    const onApply = vi.fn();
    const { rerender } = render(<EchoClinicalCopilot snapshot={snapshot} onApply={onApply} />);
    fireEvent.click(await screen.findByRole("button", { name: "Revisar agora" }));
    await screen.findByText(review.summary);
    rerender(<EchoClinicalCopilot snapshot={{ ...snapshot, current_measurements: { AE_Ao: "1.9" } }} onApply={onApply} />);
    expect(screen.getByText(/O laudo mudou desde esta revisão/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Aplicar ao rascunho" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Aplicar ao rascunho" }));
    expect(onApply).not.toHaveBeenCalled();
    rerender(<EchoClinicalCopilot snapshot={snapshot} onApply={onApply} />);
    expect(screen.getByRole("button", { name: "Aplicar ao rascunho" })).toBeDisabled();
    expect(screen.getByText(/O laudo mudou desde esta revisão/)).toBeInTheDocument();
  });

  it("cancela uma revisão em andamento e ignora a resposta antiga após edição", async () => {
    let resolveResponse!: (value: unknown) => void;
    api.post.mockImplementation(() => new Promise((resolve) => { resolveResponse = resolve; }));
    const { rerender } = render(<EchoClinicalCopilot snapshot={snapshot} onApply={vi.fn()} />);
    fireEvent.click(await screen.findByRole("button", { name: "Revisar agora" }));
    const [, body, options] = api.post.mock.calls[0];
    rerender(<EchoClinicalCopilot snapshot={{ ...snapshot, exam_context: { ...snapshot.exam_context, weight_kg: 8 } }} onApply={vi.fn()} />);
    expect(options.signal.aborted).toBe(true);
    await act(async () => resolveResponse(respond(body)));
    expect(screen.queryByText(review.summary)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Revisar agora" })).toBeEnabled();
  });

  it("invalida revisão na troca de paciente mesmo com medidas iguais sem enviar identidade", async () => {
    const onApply = vi.fn();
    const { rerender } = render(<EchoClinicalCopilot snapshot={snapshot} contextKey="paciente-privado-A" onApply={onApply} />);
    fireEvent.click(await screen.findByRole("button", { name: "Revisar agora" }));
    await screen.findByText(review.summary);
    expect(JSON.stringify(api.post.mock.calls[0][1])).not.toContain("paciente-privado");
    rerender(<EchoClinicalCopilot snapshot={snapshot} contextKey="paciente-privado-B" onApply={onApply} />);
    expect(screen.queryByRole("button", { name: "Aplicar ao rascunho" })).not.toBeInTheDocument();
    expect(screen.queryByText(review.summary)).not.toBeInTheDocument();
    expect(onApply).not.toHaveBeenCalled();
  });

  it("debounceia a observação, limita a frequência e reserva pesquisa externa à revisão manual", async () => {
    const { rerender } = render(<EchoClinicalCopilot snapshot={snapshot} onApply={vi.fn()} />);
    await screen.findByRole("button", { name: "Revisar agora" });
    vi.useFakeTimers();
    fireEvent.click(screen.getByRole("checkbox", { name: /Pesquisar literatura/ }));
    fireEvent.click(screen.getByRole("checkbox", { name: /Observar alterações/ }));
    await act(() => vi.advanceTimersByTimeAsync(2499));
    expect(api.post).not.toHaveBeenCalled();
    await act(() => vi.advanceTimersByTimeAsync(1));
    expect(api.post).toHaveBeenCalledTimes(1);
    expect(api.post.mock.calls[0][1].search_literature).toBe(false);
    rerender(<EchoClinicalCopilot snapshot={{ ...snapshot, current_measurements: { AE_Ao: "1.9" } }} onApply={vi.fn()} />);
    await act(() => vi.advanceTimersByTimeAsync(44999));
    expect(api.post).toHaveBeenCalledTimes(1);
    await act(() => vi.advanceTimersByTimeAsync(1));
    expect(api.post).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByRole("button", { name: "Revisar agora" }));
    await act(async () => {});
    expect(api.post.mock.calls[2][1].search_literature).toBe(true);
  });

  it("pausa a observação sem aproveitar resposta ainda em andamento", async () => {
    let resolveResponse!: (value: unknown) => void;
    api.post.mockImplementation(() => new Promise((resolve) => { resolveResponse = resolve; }));
    render(<EchoClinicalCopilot snapshot={snapshot} onApply={vi.fn()} />);
    await screen.findByRole("button", { name: "Revisar agora" });
    vi.useFakeTimers();
    fireEvent.click(screen.getByRole("checkbox", { name: /Observar alterações/ }));
    await act(() => vi.advanceTimersByTimeAsync(2500));
    const [, body, options] = api.post.mock.calls[0];
    fireEvent.click(screen.getByRole("checkbox", { name: /Observar alterações/ }));
    expect(options.signal.aborted).toBe(true);
    await act(async () => resolveResponse(respond(body)));
    expect(screen.queryByText(review.summary)).not.toBeInTheDocument();
    await act(() => vi.advanceTimersByTimeAsync(90000));
    expect(api.post).toHaveBeenCalledTimes(1);
  });

  it("mantém edição e nova tentativa disponíveis se a revisão falhar", async () => {
    api.post.mockRejectedValueOnce(new Error("network failure"));
    render(<EchoClinicalCopilot snapshot={snapshot} onApply={vi.fn()} />);
    fireEvent.click(await screen.findByRole("button", { name: "Revisar agora" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/Continue editando o laudo/);
    fireEvent.click(screen.getByRole("button", { name: "Revisar agora" }));
    expect(await screen.findByText(review.summary)).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledTimes(2);
  });

  it("não ativa conteúdo estruturado inativo para aplicar uma frase", async () => {
    api.post.mockImplementation((_url, body) => Promise.resolve(respond(body, {
      findings: [{ ...review.findings[0], field_key: "valva_mitral", original_text: "", kind: "phrase" }],
    })));
    const onApply = vi.fn();
    render(<EchoClinicalCopilot snapshot={{ ...snapshot, report_context: { ...snapshot.report_context, structured_active: false } }} onApply={onApply} />);
    fireEvent.click(await screen.findByRole("button", { name: "Revisar agora" }));
    await screen.findByText(review.summary);
    expect(screen.getByRole("button", { name: "Aplicar ao rascunho" })).toBeDisabled();
    expect(screen.getByText(/O conteúdo estruturado ainda não está ativo/)).toBeInTheDocument();
    expect(onApply).not.toHaveBeenCalled();
  });

  it("informa limite do backend e prazo para nova tentativa, sem repetir a chamada", async () => {
    api.post.mockRejectedValueOnce({ response: { status: 429, data: { detail: "Limite de revisões atingido." }, headers: { "retry-after": "60" } } });
    render(<EchoClinicalCopilot snapshot={snapshot} onApply={vi.fn()} />);
    fireEvent.click(await screen.findByRole("button", { name: "Revisar agora" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Limite de revisões atingido.");
    expect(screen.getByRole("alert")).toHaveTextContent("Tente novamente em 60 segundos.");
    expect(api.post).toHaveBeenCalledTimes(1);
    expect(api.post.mock.calls[0][2].timeout).toBe(115000);
  });

  it("não oferece o piloto quando o backend o desabilita", async () => {
    api.get.mockResolvedValueOnce({ data: { enabled: false, observation_interval_seconds: 45 } });
    const { container } = render(<EchoClinicalCopilot snapshot={snapshot} onApply={vi.fn()} />);
    await waitFor(() => expect(api.get).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
    expect(api.post).not.toHaveBeenCalled();
  });
});
