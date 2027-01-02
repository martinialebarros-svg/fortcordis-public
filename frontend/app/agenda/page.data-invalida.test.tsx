import { render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { apiGet, apiPatch, apiPost, router, fortinho } = vi.hoisted(() => ({
  apiGet: vi.fn(),
  apiPatch: vi.fn(),
  apiPost: vi.fn(),
  router: { push: vi.fn() },
  fortinho: { confirm: vi.fn(async () => false), notify: vi.fn() },
}));

vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("../layout-dashboard", () => ({
  default: ({ children }: { children: ReactNode }) => <>{children}</>,
}));
vi.mock("./NovoAgendamentoModal", () => ({ default: () => null }));
vi.mock("./ClienteInfoModal", () => ({ default: () => null }));
vi.mock("@/lib/axios", () => ({
  default: {
    get: (...args: unknown[]) => apiGet(...args),
    patch: (...args: unknown[]) => apiPatch(...args),
    post: (...args: unknown[]) => apiPost(...args),
  },
}));
vi.mock("@/lib/useAgendaRealtime", () => ({
  useAgendaRealtime: () => ({ conectado: true, ultimoEvento: null }),
}));
vi.mock("@/components/fortinho/FortinhoProvider", () => ({
  useFortinho: () => fortinho,
}));

import AgendaPage from "./page";

const hoje = () => {
  const agora = new Date();
  const mes = String(agora.getMonth() + 1).padStart(2, "0");
  const dia = String(agora.getDate()).padStart(2, "0");
  return `${agora.getFullYear()}-${mes}-${dia}`;
};

describe("Agenda com ?data= inexistente na URL", () => {
  beforeEach(() => {
    localStorage.setItem("token", "test-token");
    apiGet.mockReset();
    apiPatch.mockReset();
    apiPost.mockReset();
    apiGet.mockImplementation(async (url: string) => {
      if (url.startsWith("/agenda?")) return { data: { items: [] } };
      return { data: {} };
    });
  });

  it.each(["2026-13-45", "2026-02-30"])("abre no dia de hoje com data=%s", async (dataInvalida) => {
    window.history.replaceState(null, "", `/agenda?data=${dataInvalida}`);

    render(<AgendaPage />);

    await waitFor(() =>
      expect(apiGet.mock.calls.some(([url]) => String(url).startsWith("/agenda?"))).toBe(true)
    );
    const chamadasAgenda = apiGet.mock.calls
      .map(([url]) => String(url))
      .filter((url) => url.startsWith("/agenda?"));
    expect(chamadasAgenda.some((url) => url.includes(dataInvalida))).toBe(false);
    expect(chamadasAgenda.some((url) => url.includes(hoje()))).toBe(true);
    expect(screen.getAllByDisplayValue(hoje()).length).toBeGreaterThan(0);
    expect(screen.queryByDisplayValue(dataInvalida)).not.toBeInTheDocument();
  });
});
