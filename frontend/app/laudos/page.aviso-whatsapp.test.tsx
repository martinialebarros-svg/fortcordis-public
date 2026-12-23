import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import LaudosPage from "./page";

const mocks = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), router: { push: vi.fn() } }));
vi.mock("../layout-dashboard", () => ({ default: ({ children }: PropsWithChildren) => <div>{children}</div> }));
vi.mock("next/navigation", () => ({ useRouter: () => mocks.router }));
vi.mock("@/lib/axios", () => ({ default: { get: mocks.get, post: mocks.post } }));
vi.mock("@/lib/use-route-performance-ready", () => ({ useRoutePerformanceReady: vi.fn() }));

const laudo = {
  id: 7, paciente_id: 2, paciente_nome: "Bidu", paciente_tutor: "Ana", tipo: "eletrocardiograma", titulo: "Teste",
  status: "Liberado no portal", clinic_id: 4, clinica: "Clinica Teste", portal_clinica_liberado: true,
  data_laudo: "2026-12-23T12:00:00", whatsapp_envios: {},
};

beforeEach(() => {
  localStorage.setItem("token", "test-token");
  mocks.get.mockImplementation(async (url: string) => ({
    data: url.endsWith("/portal/equipe") ? [] : url === "/laudos" ? { items: [laudo], total: 1 } : { items: [], total: 0 },
  }));
});
afterEach(() => localStorage.clear());

it("limita a espera e repete a chave quando o envio ficou incerto", async () => {
  mocks.post.mockRejectedValueOnce({ code: "ECONNABORTED", message: "timeout" })
    .mockResolvedValueOnce({ data: { clinica: { status: "enviado" } } });
  render(<LaudosPage />);
  fireEvent.click(await screen.findByTitle("Avisar clínica pelo WhatsApp oficial"));
  for (const total of [1, 2]) {
    const enviar = await screen.findByRole("button", { name: "Enviar (1)" });
    await waitFor(() => expect(enviar).toBeEnabled());
    fireEvent.click(enviar);
    await waitFor(() => expect(mocks.post).toHaveBeenCalledTimes(total));
    if (total === 1) await screen.findByText(/Confira a conversa no WhatsApp antes de reenviar/);
  }
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  const [primeira, segunda] = mocks.post.mock.calls;
  expect(primeira[2]).toEqual({ timeout: 60_000 });
  expect(segunda[1].idempotency_key).toBe(primeira[1].idempotency_key);
});
