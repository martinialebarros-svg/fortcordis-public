import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import VisualizarLaudoPage from "./page";

const mocks = vi.hoisted(() => ({
  get: vi.fn(), post: vi.fn(), router: { push: vi.fn(), replace: vi.fn() }, buscarReferencia: vi.fn(),
}));
vi.mock("../../layout-dashboard", () => ({ default: ({ children }: PropsWithChildren) => <div>{children}</div> }));
vi.mock("next/navigation", () => ({ useParams: () => ({ id: "91" }), useRouter: () => mocks.router }));
vi.mock("@/lib/axios", () => ({ default: { get: mocks.get, post: mocks.post } }));
vi.mock("../hooks/useReferenciaEco", () => ({ useReferenciaEco: () => ({ buscarReferencia: mocks.buscarReferencia, loading: false }) }));

const laudo = {
  id: 91, paciente_id: 8, tipo: "eletrocardiograma", titulo: "Eletro avulso", descricao: "",
  status: "Liberado no portal", data_laudo: "2026-12-23T12:00:00", clinic_id: 4, clinica: "Clinica Teste",
  agendamento_id: null, portal_clinica_liberado: true,
  paciente: { id: 8, nome: "Bidu", tutor: "Ana", especie: "Canina" }, whatsapp_envios: {},
};
const sucesso = { data: { clinica: { status: "enviado" }, whatsapp_envios: { clinica: { status: "enviado" } } } };

async function enviar() {
  const botao = await screen.findByRole("button", { name: "Enviar (1)" });
  await waitFor(() => expect(botao).toBeEnabled());
  fireEvent.click(botao);
}
async function abrirEEnviar() {
  render(<VisualizarLaudoPage />);
  fireEvent.click(await screen.findByRole("button", { name: "Avisar WhatsApp" }));
  await enviar();
}

describe("aviso por WhatsApp no detalhe do laudo sem agendamento", () => {
  beforeEach(() => {
    mocks.get.mockReset().mockImplementation(async (url: string) => ({ data: url.endsWith("/portal/equipe") ? [] : laudo }));
    mocks.post.mockReset();
    localStorage.setItem("token", "test-token");
    vi.spyOn(window, "alert").mockImplementation(() => undefined);
  });
  afterEach(() => { localStorage.clear(); vi.restoreAllMocks(); });

  it("permite fechar durante a espera e mostra o resultado na pagina, sem alert", async () => {
    let responder: (valor: unknown) => void = () => undefined;
    mocks.post.mockReturnValue(new Promise((resolve) => { responder = resolve; }));
    await abrirEEnviar();
    expect(mocks.post.mock.calls[0][2]).toEqual({ timeout: 60_000 });
    fireEvent.click(screen.getAllByRole("button", { name: "Fechar" })[0]);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Enviando..." })).toBeDisabled();
    await act(async () => responder(sucesso));
    expect(await screen.findByText(/Aviso enviado para a clínica/)).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Avisar WhatsApp" })).toBeEnabled();
    expect(window.alert).not.toHaveBeenCalled();
  });

  it("no tempo esgotado encerra a espera e repete a mesma chave na nova tentativa", async () => {
    mocks.post.mockRejectedValueOnce({ code: "ECONNABORTED", message: "timeout" }).mockResolvedValueOnce(sucesso);
    await abrirEEnviar();
    expect(await screen.findByRole("alert")).toHaveTextContent("Confira a conversa no WhatsApp antes de reenviar");
    await enviar();
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(mocks.post.mock.calls[1][1].idempotency_key).toBe(mocks.post.mock.calls[0][1].idempotency_key);
  });

  it("apos recusa definitiva usa chave nova", async () => {
    mocks.post.mockRejectedValueOnce({ response: { status: 409, data: { detail: "A clinica nao possui WhatsApp cadastrado." } } })
      .mockResolvedValueOnce(sucesso);
    await abrirEEnviar();
    expect(await screen.findByRole("alert")).toHaveTextContent("nao possui WhatsApp");
    await enviar();
    await waitFor(() => expect(mocks.post).toHaveBeenCalledTimes(2));
    expect(mocks.post.mock.calls[1][1].idempotency_key).not.toBe(mocks.post.mock.calls[0][1].idempotency_key);
  });
});
