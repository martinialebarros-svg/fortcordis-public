import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ReferenciaComparison } from "./ReferenciaComparison";
import { buildEchoReportGroups, prepareEchoReportMeasurements } from "@/lib/echo-report-presentation";
import { parseStoredEchoMeasurements } from "@/lib/echo-derived-measurements";
import { confirmedUnitKey, updateEchoMeasurement, mergeImportedEchoMeasurements } from "@/lib/echo-unit-provenance";

const buscar = vi.hoisted(() => vi.fn(async () => null));
vi.mock("../hooks/useReferenciaEco", async () => {
  const actual = await vi.importActual<typeof import("../hooks/useReferenciaEco")>("../hooks/useReferenciaEco");
  return { ...actual, useReferenciaEco: () => ({ buscarReferencia: buscar,
    compararMedidas: actual.compararMedidasComReferencia, loading: false }) };
});

describe("cobertura por publicação e população", () => {
  it("exibe descrições felinas sem catálogo e retira números ao trocar para filhote", async () => {
    const medidas = { TAPSE: "9", MAPSE: "5.9", Fracao_encurtamento_AE: "29.4",
      TAPSE_metodo: "felino_modo_m_anatomico_apical", MAPSE_metodo: "felino_modo_m_anatomico_apical_lateral",
      AE_funcao_metodo: "felino_2d_eixo_longo" };
    const change = vi.fn();
    const { rerender } = render(<ReferenciaComparison especie="Felina" idade="4 anos" peso={4.3} medidas={medidas} onMedidaChange={change} />);
    expect((await screen.findByText("9,02 ± 2,18 mm")).closest("div.border")).toHaveClass("bg-white");
    expect(screen.getByText("5,89 ± 0,65 mm").closest("div.border")).toHaveClass("bg-white");
    expect(screen.getByText("29,4 ± 5,5 %").closest("div.border")).toHaveClass("bg-white");
    fireEvent.change(screen.getByLabelText("MAPSE felino · sítio do anel"), { target: { value: "felino_modo_m_anatomico_apical_septal" } });
    expect(change).toHaveBeenCalledWith("MAPSE_metodo", "felino_modo_m_anatomico_apical_septal");
    expect(parseStoredEchoMeasurements(medidas)).toMatchObject(medidas);
    rerender(<ReferenciaComparison especie="Felina" idade="3 meses" peso={4.3} medidas={medidas} onMedidaChange={change} />);
    expect(screen.queryByText("9,02 ± 2,18 mm")).not.toBeInTheDocument();
    expect(screen.queryByText("29,4 ± 5,5 %")).not.toBeInTheDocument();
    expect(medidas.MAPSE).toBe("5.9");
  });

  it("compara Cornell com cm normalizado uma única vez e remove a faixa no filhote", async () => {
    const medidas = { DIVEd: "3.3", [confirmedUnitKey("DIVEd")]: "cm", VE_tecnica_relatorio: "modo_m" };
    const change = vi.fn();
    const { rerender } = render(<ReferenciaComparison especie="Canina" idade="5 anos" peso={10} medidas={medidas} onMedidaChange={change} />);
    const reference = await screen.findByText(/1,27.*1,85/);
    expect(reference.closest("div.border")).toHaveClass("bg-green-50");
    const prepared = prepareEchoReportMeasurements(medidas, 10, "Canina", "5 anos");
    const row = buildEchoReportGroups(prepared.measurements, null, prepared.ambiguousKeys, 10, "Canina", "5 anos")
      .flatMap((group) => group.rows).find((item) => item.key === "DIVEd_normalizado");
    expect(row?.reference).toContain("1,27");
    expect(row?.referenceMetadata?.doi).toBe("10.1111/j.1939-1676.2004.tb02551.x");
    rerender(<ReferenciaComparison especie="Canina" idade="3 meses" peso={10} medidas={medidas} onMedidaChange={change} />);
    expect(screen.queryByText(/1,27.*1,85/)).not.toBeInTheDocument();
    expect(medidas.DIVEd).toBe("3.3");
  });

  it("mantém a descrição pulmonar canina neutra e invalida peso fora da coorte", async () => {
    const medidas = { Vmax_pulmonar: "1.8", Pulmonar_fluxo_metodo: "petrus2010_pw_esquerda_cranial" };
    const { rerender } = render(<ReferenciaComparison especie="Canina" idade="5 anos" peso={10} medidas={medidas} onMedidaChange={vi.fn()} />);
    expect((await screen.findByText(/0,95.*0,18/)).closest("div.border")).toHaveClass("bg-white");
    rerender(<ReferenciaComparison especie="Canina" idade="5 anos" peso={40} medidas={medidas} onMedidaChange={vi.fn()} />);
    expect(screen.queryByText(/0,95.*0,18/)).not.toBeInTheDocument();
  });

  it.each([[1.854, "bg-red-50"], [1.266, "bg-blue-50"], [1.85, "bg-green-50"], [1.27, "bg-green-50"]])
    ("compara Cornell antes do arredondamento de apresentação: %s", async (index, color) => {
      const medidas = { DIVEd: String(Number(index) * 10 * 10 ** 0.294), VE_tecnica_relatorio: "modo_m" };
      render(<ReferenciaComparison especie="Canina" idade="5 anos" peso={10} medidas={medidas} onMedidaChange={vi.fn()} />);
      expect((await screen.findByText(/1,27.*1,85/)).closest("div.border")).toHaveClass(String(color));
    });

  it("aplica Wiegel apenas ao Pug elegível e exibe Romito como consulta no editor e na prévia", async () => {
    const medidas = {
      Aorta: "1.52", unidade_confirmada_Aorta: "cm", VDF: "23", VSF: "8",
      VE_tecnica_relatorio: "modo_m", AE_Ao_metodo: "2d_eixo_curto_diastole_inicial_sueco",
    };
    const confirmadas = {
      ...medidas, Aorta_metodo: "pug_aorta_sueco_nao_sedado", VE_volumes_metodo: "pug_teichholz_modo_m_papilares",
    };
    const change = vi.fn();
    const props = { especie: "Canina", raca: "Pug", idade: "5 anos", peso: 8, onMedidaChange: change };
    const { rerender } = render(<ReferenciaComparison {...props} medidas={medidas} />);
    expect(screen.queryByText("IP95%: 11–19,2 mm (Pug)")).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Raiz aórtica em Pug · técnica"), { target: { value: confirmadas.Aorta_metodo } });
    expect(change).toHaveBeenCalledWith("Aorta_metodo", confirmadas.Aorta_metodo);
    expect(parseStoredEchoMeasurements(confirmadas)).toMatchObject(confirmadas);

    rerender(<ReferenciaComparison {...props} medidas={confirmadas} />);
    expect((await screen.findByText("IP95%: 11–19,2 mm (Pug)")).closest("div.border")).toHaveClass("bg-green-50");
    expect(screen.getByText("12,5–31,9 mL (Pug · consulta)").closest("div.border")).toHaveClass("bg-white");
    const prepared = prepareEchoReportMeasurements(confirmadas, 8, "Canina", "5 anos");
    const rows = buildEchoReportGroups(prepared.measurements, null, prepared.ambiguousKeys, 8, "Canina", "5 anos", "Pug")
      .flatMap((group) => group.rows);
    expect(rows.find((row) => row.key === "Aorta")?.referenceMetadata?.doi).toBe("10.1186/s12917-022-03348-8");
    expect(rows.find((row) => row.key === "VSF")?.reference).toBe("2,8–14,9 mL (Pug · consulta)");
    expect(rows.some((row) => row.key === "Aorta_metodo")).toBe(false);

    rerender(<ReferenciaComparison {...props} idade="1 ano" medidas={confirmadas} />);
    expect(screen.queryByText("IP95%: 11–19,2 mm (Pug)")).not.toBeInTheDocument();
    expect(screen.getByText("12,5–31,9 mL (Pug · consulta)")).toBeInTheDocument();
    rerender(<ReferenciaComparison {...props} raca="Mestiço de Pug" medidas={confirmadas} />);
    expect(screen.queryByText(/18,4 ± 2,5 mm/)).not.toBeInTheDocument();
    expect(screen.queryByText("12,5–31,9 mL (Pug · consulta)")).not.toBeInTheDocument();
    rerender(<ReferenciaComparison {...props} raca="Cavalier King Charles Spaniel" medidas={confirmadas} />);
    expect(screen.getByText(/18,4 ± 2,5 mm/).closest("div.border")).toHaveClass("bg-white");
    rerender(<ReferenciaComparison {...props} peso={12} raca="Cavalier King Charles Spaniel" medidas={confirmadas} />);
    expect(screen.queryByText(/18,4 ± 2,5 mm/)).not.toBeInTheDocument();
  });

  it("exibe LAD pediátrico com protocolo próprio, distinto do AE/Ao", async () => {
    const medidas = { AE_diametro_max: "9", Pediatria_protocolo: "gunther_harrington_2021_sem_sedacao",
      AE_diametro_metodo: "2d_eixo_longo_fim_sistole", VE_tecnica_relatorio: "modo_m" };
    render(<ReferenciaComparison especie="Felina" idade="3 meses" peso={1.3} medidas={medidas} onMedidaChange={vi.fn()} />);
    expect((await screen.findByText(/6,50.*11,40/)).closest("div.border")).toHaveClass("bg-green-50");
    expect(screen.getByLabelText("Diâmetro máximo do átrio esquerdo · aquisição")).toHaveValue("2d_eixo_longo_fim_sistole");
  });

  it.each(["1_8", "18abc", "0x12", "1.8.0"])("não libera fonte atrial a partir de diâmetro malformado: %s", async (value) => {
    const medidas = { AE_diametro_max: value, AE_diametro_min: "1.35",
      unidade_confirmada_AE_diametro_max: "cm", unidade_confirmada_AE_diametro_min: "cm",
      AE_diametro_metodo: "2d_eixo_longo_fim_sistole", AE_funcao_metodo: "felino_2d_eixo_longo" };
    render(<ReferenciaComparison especie="Felina" idade="5 anos" peso={4.3} medidas={medidas} onMedidaChange={vi.fn()} />);
    await screen.findByRole("region", { name: "Protocolos das referências complementares" });
    expect(screen.queryByText("29,4 ± 5,5 %")).not.toBeInTheDocument();
    expect(screen.queryByText(/Mediana 14,8/)).not.toBeInTheDocument();
    const prepared = prepareEchoReportMeasurements(medidas, 4.3, "Felina", "5 anos");
    const rows = buildEchoReportGroups(prepared.measurements, null, prepared.ambiguousKeys, 4.3, "Felina", "5 anos").flatMap(group => group.rows);
    expect(rows.some(row => row.referenceMetadata?.doi === "10.1016/j.jvc.2024.08.002")).toBe(false);
  });

  it.each(["edit", "import"])("invalida aquisições complementares após %s sem apagar valores", (action) => {
    const raw = { MAPSE: "5.9", MAPSE_metodo: "felino_modo_m_anatomico_apical_lateral",
      AE_diametro_max: "10", AE_diametro_metodo: "2d_eixo_longo_fim_sistole", AE_funcao_metodo: "felino_2d_eixo_longo",
      Vmax_pulmonar: "0.9", Pulmonar_fluxo_metodo: "petrus2010_pw_esquerda_cranial",
      Aorta: "15", Aorta_metodo: "pug_aorta_sueco_nao_sedado" };
    for (const [key, value, methods] of [
      ["MAPSE", "6", ["MAPSE_metodo"]],
      ["AE_diametro_max", "11", ["AE_diametro_metodo", "AE_funcao_metodo"]],
      ["Vmax_pulmonar", "1", ["Pulmonar_fluxo_metodo"]],
      ["Aorta", "16", ["Aorta_metodo"]],
    ] as const) {
      const result = action === "edit" ? updateEchoMeasurement(raw, key, value) : mergeImportedEchoMeasurements(raw, { [key]: value });
      for (const method of methods) expect(result).not.toHaveProperty(method);
      expect(result[key]).toBe(value);
    }
    const methodChange = action === "edit" ? updateEchoMeasurement(raw, "AE_Ao_metodo", "outro")
      : mergeImportedEchoMeasurements(raw, { AE_Ao_metodo: "outro" });
    expect(methodChange).not.toHaveProperty("Aorta_metodo");
    expect(methodChange.Aorta).toBe("15");
    expect(raw.MAPSE).toBe("5.9");
  });
});
