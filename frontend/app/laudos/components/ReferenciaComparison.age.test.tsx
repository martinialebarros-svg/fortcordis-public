import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PatientAgeFields } from "@/components/pacientes/PatientAgeFields";
import { calcularIdadeComFonte, patientAgeForm } from "@/lib/paciente-idade";
import { ReferenciaComparison } from "./ReferenciaComparison";

const buscar = vi.hoisted(() => vi.fn(async () => null));
vi.mock("../hooks/useReferenciaEco", async () => {
  const actual = await vi.importActual<typeof import("../hooks/useReferenciaEco")>("../hooks/useReferenciaEco");
  return { ...actual, useReferenciaEco: () => ({ buscarReferencia: buscar,
    compararMedidas: actual.compararMedidasComReferencia, loading: false }) };
});

const medidas = Object.freeze({ DIVEd: "21.49", VE_tecnica_relatorio: "modo_m" });
const onMedidaChange = vi.fn();
function Form() {
  const [value, setValue] = useState(patientAgeForm({ data_nascimento: "10", idade_fonte: "nascimento" }));
  return <>
    <PatientAgeFields value={value} onChange={setValue} referenceDate="2026-12-08" />
    <ReferenciaComparison especie="Canina" peso={5.5} idade={calcularIdadeComFonte(value, "2026-12-08")}
      medidas={medidas} onMedidaChange={onMedidaChange} />
  </>;
}

describe("correção da idade na comparação", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-12T13:30:00Z"));
  });
  afterEach(() => vi.useRealTimers());

  it("orienta nascimento parcial e aplica faixa somente após declaração explícita, preservando medidas e nascimento", async () => {
    render(<Form />);
    const birth = screen.getByLabelText("Data de nascimento ou ano");
    expect(birth).toHaveValue("10");
    expect(birth).toHaveAttribute("aria-invalid", "true");
    expect(birth).toHaveAccessibleDescription(/Idade informada.*10 anos/);
    expect(screen.getByText("a confirmar")).toBeInTheDocument();
    expect(await screen.findByRole("status")).toHaveTextContent("Comparação limitada: idade não confirmada");
    expect(screen.queryByText(/1,27.*1,85/)).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Idade informada"), { target: { value: "10 anos" } });
    expect(screen.getByText("10a (estimada)")).toBeInTheDocument();
    expect((await screen.findByText(/1,27.*1,85/)).closest("div.border")).toHaveClass("bg-green-50");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(birth).toHaveValue("10");
    expect(birth).not.toHaveAttribute("aria-invalid");

    fireEvent.change(screen.getByLabelText("Idade informada"), { target: { value: "10 ou 12 anos" } });
    expect(screen.getByRole("status")).toHaveTextContent("Comparação limitada");
    expect(screen.queryByText(/1,27.*1,85/)).not.toBeInTheDocument();
    expect(onMedidaChange).not.toHaveBeenCalled();
    expect(medidas.DIVEd).toBe("21.49");
  });

  it("oferece retorno ao paciente mesmo sem peso para buscar catálogo", () => {
    const edit = vi.fn();
    render(<ReferenciaComparison especie="Felina" medidas={{}} onMedidaChange={vi.fn()} onEditPatient={edit} />);
    fireEvent.click(screen.getByRole("button", { name: "Corrigir idade na aba Paciente" }));
    expect(edit).toHaveBeenCalledOnce();
    expect(buscar).not.toHaveBeenCalled();
  });
});
