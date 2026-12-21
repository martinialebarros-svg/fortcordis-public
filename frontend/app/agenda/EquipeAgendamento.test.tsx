import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import EquipeAgendamento from "./EquipeAgendamento";

const api = vi.hoisted(() => ({ get: vi.fn(), put: vi.fn() }));
vi.mock("@/lib/axios", () => ({ default: api }));

it("abre, edita e salva somente o agendamento selecionado", async () => {
  HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  HTMLDialogElement.prototype.close = function () { this.open = false; };
  const ag = { agendamento_id: 21, inicio: "2026-10-20T13:00:00Z", clinica_id: 8,
    cirurgiao_id: 42, anestesista_id: null, versao: 1 };
  api.get.mockImplementation(async (url: string) => ({ data: url === "/agenda/21/equipe" ? ag
    : url === "/agenda/22/equipe" ? { ...ag, agendamento_id: 22, cirurgiao_id: null, versao: 0 }
    : { items: [{ id: 42, nome_exibicao: "Ana", crmv: "CE-123" }] } }));
  api.put.mockResolvedValue({});
  const { rerender } = render(<EquipeAgendamento id={21} paciente="Pingo"/>);
  fireEvent.click(screen.getByText("Equipe cirúrgica"));
  await screen.findByText("Ana · CE-123");
  fireEvent.click(screen.getByText("Remover"));
  fireEvent.click(screen.getByText("Salvar equipe"));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(api.put).toHaveBeenCalledWith("/agenda/21/equipe", { cirurgiao_id: null, anestesista_id: null, versao: 1 });
  rerender(<EquipeAgendamento id={22} paciente="Pingo"/>);
  fireEvent.click(screen.getByText("Equipe cirúrgica"));
  await screen.findByLabelText("Cirurgião");
  expect(screen.queryByText("Ana · CE-123")).toBeNull();
  fireEvent.click(screen.getByText("Cancelar"));
  expect(api.put).toHaveBeenCalledTimes(1);
});
