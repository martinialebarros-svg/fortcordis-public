import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import VisualizarLaudoPage from "./page";

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  router: { push: vi.fn(), replace: vi.fn() },
  buscarReferencia: vi.fn(),
}));
vi.mock("../../layout-dashboard", () => ({ default: ({ children }: PropsWithChildren) => <div>{children}</div> }));
vi.mock("next/navigation", () => ({ useParams: () => ({ id: "91" }), useRouter: () => mocks.router }));
vi.mock("@/lib/axios", () => ({ default: { get: mocks.get, post: mocks.post } }));
vi.mock("../hooks/useReferenciaEco", () => ({ useReferenciaEco: () => ({ buscarReferencia: mocks.buscarReferencia, loading: false }) }));

const laudo = {
  id: 91,
  paciente_id: 8,
  tipo: "eletrocardiograma",
  titulo: "Eletrocardiograma domiciliar",
  descricao: "",
  status: "Finalizado",
  data_laudo: "2026-12-16T12:00:00",
  atendimento_domiciliar: true,
  origem_atendimento: "domiciliar",
  paciente: { id: 8, nome: "Bidu", tutor: "Ana", especie: "Canina" },
  whatsapp_envios: {},
};

describe("envio do PDF domiciliar ao tutor no detalhe do laudo", () => {
  beforeEach(() => {
    mocks.get.mockReset().mockResolvedValue({ data: laudo });
    mocks.post.mockReset();
    mocks.buscarReferencia.mockResolvedValue(null);
    localStorage.setItem("token", "test-token");
    vi.spyOn(window, "confirm").mockReturnValue(true);
    vi.spyOn(window, "alert").mockImplementation(() => undefined);
  });
  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("mostra o botao de envio ao tutor para laudo domiciliar finalizado", async () => {
    render(<VisualizarLaudoPage />);
    expect(await screen.findByRole("button", { name: /Enviar PDF do laudo de Bidu ao tutor pelo WhatsApp/ })).toBeInTheDocument();
  });

  it("envia o PDF ao tutor e registra o resultado da API", async () => {
    mocks.post.mockResolvedValue({
      data: { message_id: "wamid.1", whatsapp_envios: { tutor: { status: "enviado", em: "2026-12-16T12:00:00", erro: null } } },
    });
    render(<VisualizarLaudoPage />);
    fireEvent.click(await screen.findByRole("button", { name: /Enviar PDF do laudo de Bidu ao tutor pelo WhatsApp/ }));
    await waitFor(() => expect(mocks.post).toHaveBeenCalledWith("/laudos/91/whatsapp-tutor", { idempotency_key: expect.any(String) }));
    expect(await screen.findByRole("button", { name: /Enviar PDF do laudo de Bidu ao tutor pelo WhatsApp/ })).toHaveTextContent("Reenviar PDF ao tutor");
  });

  it("nao mostra o botao quando o laudo nao e domiciliar", async () => {
    mocks.get.mockResolvedValue({ data: { ...laudo, atendimento_domiciliar: false, origem_atendimento: "clinica_parceira" } });
    render(<VisualizarLaudoPage />);
    await screen.findByRole("heading", { name: "Visualizar laudo" });
    expect(screen.queryByRole("button", { name: /ao tutor pelo WhatsApp/ })).not.toBeInTheDocument();
  });
});
