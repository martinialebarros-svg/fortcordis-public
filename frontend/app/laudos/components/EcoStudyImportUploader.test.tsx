import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { DadosExameImportados } from "@/lib/xml-import";
import { directAorticImportToLvot } from "@/lib/eco-study-outflow-review";
import { mapImportedEchoMeasurements } from "@/lib/echo-outflow-editor";
import { prepareEchoReportMeasurements } from "@/lib/echo-report-presentation";
import EcoStudyImportUploader from "./EcoStudyImportUploader";

const { importarEstudoEco } = vi.hoisted(() => ({ importarEstudoEco: vi.fn() }));
vi.mock("@/lib/eco-study-import", () => ({ importarEstudoEco }));

function fixture(): DadosExameImportados {
  return {
    paciente: { nome: "", tutor: "", raca: "", especie: "Felina", peso: "", idade: "", sexo: "", telefone: "", data_exame: "" },
    clinica: "", veterinario_solicitante: "", fc: "",
    medidas: { Vmax_aorta: 4.06, Grad_aorta: 66.96, Vmax_aorta_origem: "importado",
      Vmax_aorta_rotulo_origem: "VA Vmáx", Grad_aorta_origem: "importado",
      Grad_aorta_rotulo_origem: "VA PG máx", Vmax_VSVD: 0.75, Grad_VSVD: 2.28, Onda_E: 0.54 },
    medidas_extraidas: [
      { campo: "Vmax_aorta", rotulo: "Vmax aorta", valor: 4.06, unidade: "m/s", valor_original: 4.06,
        unidade_original: "m/s", confianca: 0.99, pagina: 1, texto_origem: "VA Vmáx 4.06 m/s", origem: "pdf:text", status: "sugerida" },
      { campo: "Grad_aorta", rotulo: "Gradiente aorta", valor: 66.96, unidade: "mmHg", valor_original: 66.96,
        unidade_original: "mmHg", confianca: 0.99, pagina: 1, texto_origem: "VA PG máx 66.96 mmHg", origem: "pdf:text", status: "sugerida" },
    ],
  };
}

function upload() {
  fireEvent.change(document.querySelector('input[type="file"]')!, { target: { files: [new File(["fixture"], "doppler.pdf", { type: "application/pdf" })] } });
}

describe("revisão do local de aquisição VA", () => {
  beforeEach(() => importarEstudoEco.mockResolvedValue(fixture()));

  it("mantém fluxo aórtico por padrão e só aplica após revisão", async () => {
    const apply = vi.fn();
    render(<EcoStudyImportUploader onDadosImportados={apply} />);
    upload();
    expect(await screen.findByLabelText(/Local de aquisição/)).toHaveValue("aorta");
    expect(apply).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Aplicar 2 medida(s)" }));
    expect(apply.mock.calls[0][0].medidas).toEqual(fixture().medidas);
  });

  it("direciona o par para VSVE sem duplicar nem recalcular, e reinicia a escolha em outro estudo", async () => {
    const apply = vi.fn();
    render(<EcoStudyImportUploader onDadosImportados={apply} />);
    upload();
    fireEvent.change(await screen.findByLabelText(/Local de aquisição/), { target: { value: "VSVE" } });
    expect(screen.getByText(/O gradiente informado não será recalculado/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Aplicar 2 medida(s)" }));
    const data = apply.mock.calls[0][0] as DadosExameImportados;
    expect(data.medidas).toEqual({ Vmax_VSVE: 4.06, Grad_VSVE: 66.96, Vmax_VSVE_origem: "importado",
      Vmax_VSVE_rotulo_origem: "VA Vmáx", Grad_VSVE_origem: "importado", Grad_VSVE_rotulo_origem: "VA PG máx",
      Vmax_VSVD: 0.75, Grad_VSVD: 2.28, Onda_E: 0.54 });
    expect(data.medidas_extraidas?.[0].texto_origem).toBe("VA Vmáx 4.06 m/s");
    const editor = mapImportedEchoMeasurements(data.medidas);
    expect(prepareEchoReportMeasurements(editor, "4", "Felina").measurements.Grad_VSVE).toBe("66.96");
    upload();
    await waitFor(() => expect(screen.getByLabelText(/Local de aquisição/)).toHaveValue("aorta"));
    fireEvent.click(screen.getByRole("button", { name: "Limpar estudo" }));
    expect(screen.queryByLabelText(/Local de aquisição/)).not.toBeInTheDocument();
  });

  it.each(["medida", "candidato conflitante"])("impede colisão com VSVE: %s", async (kind) => {
    const data = fixture();
    if (kind === "medida") data.medidas.Grad_VSVE = "a conferir";
    else data.medidas_extraidas!.push({ ...data.medidas_extraidas![0], campo: "Vmax_VSVE", status: "conflito" });
    importarEstudoEco.mockResolvedValue(data);
    render(<EcoStudyImportUploader onDadosImportados={vi.fn()} />);
    upload();
    await screen.findByLabelText(/Local de aquisição/);
    expect(screen.getByRole("option", { name: /Direcionar/ })).toBeDisabled();
    expect(directAorticImportToLvot(data)).toBeNull();
  });

  it("preserva gradiente não resolvido e não modifica o resultado original", () => {
    const data = fixture();
    data.medidas.Grad_aorta = "Conflito de medidas no exame de origem";
    data.medidas_extraidas![1].status = "conflito";
    const reviewed = directAorticImportToLvot(data)!;
    expect(reviewed.medidas.Grad_VSVE).toBe("Conflito de medidas no exame de origem");
    expect(reviewed.medidas_extraidas![1].status).toBe("conflito");
    expect(data.medidas.Vmax_aorta).toBe(4.06);
    expect(data.medidas).not.toHaveProperty("Vmax_VSVE");
  });
});
