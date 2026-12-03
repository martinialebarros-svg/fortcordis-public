import { afterEach, describe, expect, it, vi } from "vitest";
import { baixarLaudoPdf } from "./laudo-pdf";

function response(status: number, body: unknown) {
  return { ok: status >= 200 && status < 300, status, json: async () => body } as Response;
}

afterEach(() => vi.unstubAllGlobals());

describe("bloqueio de PDF incompleto", () => {
  it("exibe a pendência do servidor e não tenta contornar o bloqueio pelo PDF direto", async () => {
    const fetchMock = vi.fn().mockResolvedValue(response(422, { detail: "Preencha Análise qualitativa: Valvas" }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(baixarLaudoPdf(1, "laudo.pdf")).rejects.toThrow("Análise qualitativa: Valvas");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("mantém o bloqueio quando um link de cache antigo é recusado", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(response(200, { job_id: 5, download_url: "/api/v1/laudos/pdf-jobs/5/download" }))
      .mockResolvedValueOnce(response(422, { detail: "Envio e emissão bloqueados" }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(baixarLaudoPdf(1, "laudo.pdf")).rejects.toThrow("Envio e emissão bloqueados");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("preserva o fallback e a mensagem de bloqueio se o processamento assíncrono estiver indisponível", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(response(503, {}))
      .mockResolvedValueOnce(response(422, { detail: "Conclusão do exame obrigatória" }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(baixarLaudoPdf(1, "laudo.pdf")).rejects.toThrow("Conclusão do exame obrigatória");
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[1][0]).toBe("/api/v1/laudos/1/pdf");
  });
});
