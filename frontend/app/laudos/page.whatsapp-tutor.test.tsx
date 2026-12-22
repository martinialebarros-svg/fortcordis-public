import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import LaudosPage from "./page";

const mocks = vi.hoisted(() => ({
  get: vi.fn(), post: vi.fn(), router: { push: vi.fn() },
}));
vi.mock("../layout-dashboard", () => ({ default: ({ children }: PropsWithChildren) => <div>{children}</div> }));
vi.mock("next/navigation", () => ({ useRouter: () => mocks.router }));
vi.mock("@/lib/axios", () => ({ default: { get: mocks.get, post: mocks.post } }));
vi.mock("@/lib/use-route-performance-ready", () => ({ useRoutePerformanceReady: vi.fn() }));

const laudo = {
  id: 7, paciente_id: 2, paciente_nome: "Paciente teste", paciente_tutor: "Tutor teste",
  tipo: "ecocardiograma", titulo: "Teste", status: "Finalizado", atendimento_domiciliar: true,
  data_laudo: "2026-12-16T12:00:00", whatsapp_envios: {},
};
const envio = { tutor: { status: "enviado", em: "2026-12-16T12:00:00", erro: null } };

function carregar(items: object[]) {
  mocks.get.mockImplementation(async (url: string) => ({
    data: url === "/laudos" ? { items, total: items.length } : { items: [], total: 0 },
  }));
}

describe("feedback persistente do WhatsApp ao tutor", () => {
  beforeEach(() => {
    mocks.get.mockReset();
    mocks.post.mockReset();
    localStorage.setItem("token", "test-token");
    vi.spyOn(window, "confirm").mockReturnValue(true);
    carregar([laudo]);
  });
  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("mostra o envio existente ao carregar e ao abrir novamente a lista", async () => {
    carregar([{ ...laudo, whatsapp_envios: envio }]);
    const view = render(<LaudosPage />);
    expect(await screen.findByText("WhatsApp tutor enviado")).toHaveAttribute("title", expect.stringContaining("Enviado ao tutor em"));
    view.unmount();
    render(<LaudosPage />);
    expect(await screen.findByText("WhatsApp tutor enviado")).toBeInTheDocument();
    expect(mocks.post).not.toHaveBeenCalled();
  });

  it("atualiza o indicador imediatamente usando o resultado da API", async () => {
    mocks.post.mockResolvedValue({ data: { message_id: "wamid.1", whatsapp_envios: envio } });
    render(<LaudosPage />);
    fireEvent.click(await screen.findByRole("button", { name: /Enviar PDF do laudo de Paciente teste ao tutor pelo WhatsApp/ }));
    expect(await screen.findByText("WhatsApp tutor enviado")).toBeInTheDocument();
    expect(mocks.post).toHaveBeenCalledWith("/laudos/7/whatsapp-tutor", { idempotency_key: expect.any(String) });
    expect(mocks.post).toHaveBeenCalledTimes(1);
  });

  it("não indica sucesso em erro e reutiliza a chave para tentar novamente", async () => {
    mocks.post.mockRejectedValueOnce(new Error("Falha"))
      .mockResolvedValueOnce({ data: { whatsapp_envios: envio } });
    render(<LaudosPage />);
    const button = await screen.findByRole("button", { name: /Enviar PDF do laudo de Paciente teste ao tutor pelo WhatsApp/ });
    fireEvent.click(button);
    await screen.findByText("Falha");
    expect(screen.queryByText("WhatsApp tutor enviado")).not.toBeInTheDocument();
    await waitFor(() => expect(button).not.toBeDisabled());
    fireEvent.click(button);
    await screen.findByText("WhatsApp tutor enviado");
    expect(mocks.post.mock.calls[1][1]).toEqual(mocks.post.mock.calls[0][1]);
  });

  it("preserva o indicador da clínica e não inventa envio ao tutor", async () => {
    carregar([{ ...laudo, atendimento_domiciliar: false, whatsapp_liberacao_status: "enviado" }]);
    render(<LaudosPage />);
    expect(await screen.findByText("WhatsApp enviado")).toBeInTheDocument();
    expect(screen.queryByText("WhatsApp tutor enviado")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /ao tutor pelo WhatsApp/ })).not.toBeInTheDocument();
  });

  it("mostra o botao de envio ao tutor para laudo domiciliar avulso", async () => {
    carregar([{ ...laudo, tipo: "eletrocardiograma", atendimento_domiciliar: true }]);
    render(<LaudosPage />);
    expect(await screen.findByRole("button", { name: /Enviar PDF do laudo de Paciente teste ao tutor pelo WhatsApp/ })).toBeInTheDocument();
  });
});
