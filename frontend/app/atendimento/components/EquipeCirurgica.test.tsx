import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import EquipeCirurgica from "./EquipeCirurgica";

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock("@/lib/axios", () => ({ default: api }));
const vet = { id: 42, nome_exibicao: "Ana", crmv: "CE-123" };

it("busca por CRMV na clínica e permite remover a seleção", async () => {
  const alterar = vi.fn();
  api.get.mockResolvedValue({ data: { items: [vet] } });
  const { rerender } = render(<EquipeCirurgica clinica="8" equipe={{}} alterar={alterar}/>);
  fireEvent.change(screen.getByLabelText("Cirurgião"), { target: { value: "123" } });
  fireEvent.click(await screen.findByText("Ana · CE-123"));
  expect(api.get.mock.calls[0][1].params).toEqual({ q: "123", clinica_id: "8" });
  expect(alterar).toHaveBeenCalledWith("cirurgiao_id", 42);
  rerender(<EquipeCirurgica clinica="8" equipe={{ cirurgiao_id: 42 }} alterar={alterar}/>);
  fireEvent.click(screen.getByText("Remover"));
  expect(alterar).toHaveBeenCalledWith("cirurgiao_id", null);
  expect(api.post).not.toHaveBeenCalled();
});

it("cadastra anestesista sem liberar todos os laudos", async () => {
  const alterar = vi.fn();
  api.post.mockResolvedValue({ data: vet });
  render(<EquipeCirurgica clinica="8" equipe={{}} alterar={alterar}/>);
  fireEvent.click(screen.getByText("+ Cadastrar anestesista"));
  for (const [label, value] of Object.entries({
    "Nome completo": "Ana", "CRMV com UF": "CE-123", WhatsApp: "85999999999",
    "E-mail": "ana@example.com", Cidade: "Fortaleza", "UF da cidade": "CE",
  })) fireEvent.change(screen.getByLabelText(label), { target: { value } });
  fireEvent.click(screen.getByLabelText("Atende nesta clínica"));
  fireEvent.click(screen.getByText("Cadastrar e selecionar"));
  await waitFor(() => expect(alterar).toHaveBeenCalledWith("anestesista_id", 42));
  expect(api.post.mock.calls[0][1].clinicas_vinculadas).toEqual([{ clinica_id: 8, receber_todos_laudos: false }]);
});
