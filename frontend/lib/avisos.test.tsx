import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { toast } from "sonner";
import { afterEach, describe, expect, it, vi } from "vitest";
import AvisosToaster from "@/components/system/AvisosToaster";
import { avisar } from "./avisos";

afterEach(() => {
  act(() => void toast.dismiss());
  vi.restoreAllMocks();
});

describe("avisar", () => {
  it.each([
    ["sucesso", "success"],
    ["atencao", "warning"],
    ["erro", "error"],
  ] as const)("mostra o aviso de %s sem abrir a janela do navegador", async (tipo, tipoSonner) => {
    const alerta = vi.spyOn(window, "alert").mockImplementation(() => {});
    render(<AvisosToaster />);
    act(() => void avisar[tipo](`Mensagem de ${tipo}`));

    const texto = await screen.findByText(`Mensagem de ${tipo}`);
    expect(texto.closest("[data-sonner-toast]")).toHaveAttribute("data-type", tipoSonner);
    expect(texto.closest("[aria-live='polite']")).not.toBeNull();
    expect(alerta).not.toHaveBeenCalled();
  });

  it("permite fechar o aviso antes do tempo", async () => {
    render(<AvisosToaster />);
    act(() => void avisar.erro("Erro ao salvar"));
    await screen.findByText("Erro ao salvar");
    fireEvent.click(screen.getByRole("button", { name: "Fechar aviso" }));
    await waitFor(() => expect(screen.queryByText("Erro ao salvar")).not.toBeInTheDocument());
  });

  it("mantem visiveis o alerta e o sucesso disparados no mesmo salvamento", async () => {
    render(<AvisosToaster />);
    act(() => {
      avisar.atencao("Push foi desativado");
      avisar.sucesso("Configuracoes salvas");
    });
    expect(await screen.findByText("Push foi desativado")).toBeInTheDocument();
    expect(screen.getByText("Configuracoes salvas")).toBeInTheDocument();
    // Empilhado, o segundo aviso cobriria o primeiro.
    for (const aviso of document.querySelectorAll("[data-sonner-toast]")) {
      expect(aviso).toHaveAttribute("data-expanded", "true");
    }
  });
});
