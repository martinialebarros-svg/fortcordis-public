import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AxiosHeaders, type AxiosAdapter, type InternalAxiosRequestConfig } from "axios";
import api from "@/lib/axios";
import ChavesApiPanel from "./ChavesApiPanel";

const SEGREDO = "fcapi_segredo-de-teste-sintetico";

describe("painel de chaves de API", () => {
  let requests: InternalAxiosRequestConfig[];
  let previousAdapter: typeof api.defaults.adapter;
  let lista: unknown[];
  let escritaPermitida: boolean;

  beforeEach(() => {
    requests = [];
    escritaPermitida = true;
    lista = [
      {
        id: 1, nome: "Antiga", escopo: "leitura", prefixo: "fcapi_abc123", usuario_nome: "Admin",
        expira_em: "2027-01-01T00:00:00+00:00", situacao: "ativa",
      },
    ];
    previousAdapter = api.defaults.adapter;
    const adapter: AxiosAdapter = async (config) => {
      requests.push(config);
      let data: unknown = {};
      if (config.method === "get" && config.url === "/admin/chaves-api") data = lista;
      else if (config.url === "/admin/chaves-api/opcoes") {
        data = {
          escrita_permitida: escritaPermitida,
          validade_padrao_dias: { leitura: 90, escrita: 90 },
          validade_maxima_dias: { leitura: 365, escrita: 180 },
        };
      } else if (config.method === "post") {
        data = { id: 2, nome: "Nova", escopo: "escrita", prefixo: "fcapi_segred", situacao: "ativa", chave: SEGREDO };
      }
      return { data, status: 200, statusText: "OK", headers: new AxiosHeaders(), config };
    };
    api.defaults.adapter = adapter;
  });

  afterEach(() => {
    api.defaults.adapter = previousAdapter;
    vi.restoreAllMocks();
  });

  it("lista as chaves sem segredo e cria uma mostrando o segredo uma vez", async () => {
    render(<ChavesApiPanel />);
    expect(await screen.findByText("Antiga")).toBeTruthy();
    expect(screen.queryByTestId("chave-api-segredo")).toBeNull();

    fireEvent.change(screen.getByPlaceholderText(/Conferências/), { target: { value: "Nova" } });
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "escrita" } });
    fireEvent.click(screen.getByRole("button", { name: "Criar chave" }));

    expect((await screen.findByTestId("chave-api-segredo")).textContent).toBe(SEGREDO);
    const post = requests.find((r) => r.method === "post");
    expect(JSON.parse(String(post?.data))).toEqual({ nome: "Nova", escopo: "escrita", validade_dias: 90 });

    fireEvent.click(screen.getByRole("button", { name: "Já guardei" }));
    expect(screen.queryByTestId("chave-api-segredo")).toBeNull();
  });

  it("desabilita a escrita quando o servidor não permite", async () => {
    escritaPermitida = false;
    render(<ChavesApiPanel />);
    await screen.findByText("Antiga");
    await waitFor(() => {
      const opcao = screen.getByRole("option", { name: /Leitura e escrita/ }) as HTMLOptionElement;
      expect(opcao.disabled).toBe(true);
    });
  });

  it("recusa validade acima do limite sem chamar o servidor", async () => {
    render(<ChavesApiPanel />);
    await screen.findByText("Antiga");
    fireEvent.change(screen.getByPlaceholderText(/Conferências/), { target: { value: "X" } });
    fireEvent.change(screen.getByPlaceholderText(/máx\. 365/), { target: { value: "400" } });
    fireEvent.click(screen.getByRole("button", { name: "Criar chave" }));
    expect((await screen.findByRole("alert")).textContent).toMatch(/entre 1 e 365/);
    expect(requests.some((r) => r.method === "post")).toBe(false);
  });

  it("revoga após confirmação", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    render(<ChavesApiPanel />);
    fireEvent.click(await screen.findByRole("button", { name: "Revogar" }));
    await waitFor(() => expect(requests.some((r) => r.method === "delete" && r.url === "/admin/chaves-api/1")).toBe(true));
  });
});
