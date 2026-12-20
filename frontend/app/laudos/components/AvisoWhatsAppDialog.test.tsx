import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import AvisoWhatsAppDialog from "./AvisoWhatsAppDialog";

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock("@/lib/axios", () => ({ default: api }));

it("exige seleção explícita da equipe, bloqueia cadastro incompleto e não duplica o solicitante", async () => {
  const enviar = vi.fn();
  const vet = { chave: "equipe:7:2:liberar", partner_id: 2, nome: "Lia", papeis: ["Anestesista"], tem_whatsapp: true };
  api.get.mockResolvedValue({ data: [
    vet,
    { ...vet, nome: "Ana", chave: "equipe:7:3", partner_id: 3, tem_whatsapp: false },
    { ...vet, nome: "João", chave: "equipe:7:4", partner_id: 4, liberado: true },
  ] });
  render(<AvisoWhatsAppDialog laudoId={1} laudo={{
    portal_veterinarios_destinos: [{ partner_id: 4, nome: "João", liberado: true }],
  }} onCancelar={vi.fn()} onEnviar={enviar}/>);
  const lia = await screen.findByRole("checkbox", { name: /Lia/ });
  expect(lia).not.toBeChecked();
  expect(screen.getByRole("checkbox", { name: /Ana/ })).toBeDisabled();
  fireEvent.click(screen.getByRole("checkbox", { name: /João/ }));
  fireEvent.click(lia);
  fireEvent.click(screen.getByRole("button", { name: /Liberar e enviar/ }));
  expect(enviar).toHaveBeenCalledWith(["equipe:7:2:liberar"]);
  expect(api.post).not.toHaveBeenCalled();
});
