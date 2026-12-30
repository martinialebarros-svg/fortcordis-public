import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { EchoDiastolicProtocol } from "./EchoDiastolicProtocol";
import { ReferenciaComparison } from "./ReferenciaComparison";
import { mergeImportedEchoMeasurements, updateEchoMeasurement } from "@/lib/echo-unit-provenance";
import { parseStoredEchoMeasurements } from "@/lib/echo-derived-measurements";
import { TSAI_TDI_METHOD } from "@/lib/echo-canine-diastolic-reference";
import { useEchoMeasurements } from "../hooks/useEchoMeasurements";

vi.mock("@/lib/axios", () => ({ default: { get: vi.fn(async () => ({ data: null })) } }));
const measured = { Onda_E: ".47", Onda_A: ".67", E_A: ".70", TRIV: "85", e_doppler: ".07", a_doppler: ".12", E_E_linha: "6.71", doppler_tecidual_relacao: ".58" };

describe("canine protocol and real evidence comparison", () => {
  it("carrega os padrões no novo exame e preserva a troca explícita de ondas após importação", async () => {
    function NewReport() {
      const { measurements, importMeasurements, setProtocolMeasurement } = useEchoMeasurements({ newReportSpecies: "Canina" });
      return <>
        <ReferenciaComparison especie="Canina" medidas={measurements} onMedidaChange={setProtocolMeasurement} />
        <button onClick={() => importMeasurements(measured)}>Importar medidas sintéticas</button>
      </>;
    }
    render(<NewReport />);
    expect(screen.getByLabelText("Aquisição transmitral e TRIV")).toHaveValue("canino_nao_sedado_pw_apical");
    expect(screen.getByLabelText("Técnica e sítio do Doppler tecidual")).toHaveValue("canino_pw_basal_lateral_wess");
    expect(screen.getByLabelText("Ondas transmitrais E/A")).toHaveValue("separadas");
    expect(screen.getByLabelText("Ondas teciduais e'/a'")).toHaveValue("separadas");
    fireEvent.click(screen.getByText("Importar medidas sintéticas"));
    expect(await screen.findByText("IR95%: 0,51-1,10 m/s")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Ondas transmitrais E/A"), { target: { value: "fundidas" } });
    fireEvent.click(screen.getByText("Importar medidas sintéticas"));
    expect(screen.getByLabelText("Ondas transmitrais E/A")).toHaveValue("fundidas");
    expect(screen.getByLabelText("Ondas teciduais e'/a'")).toHaveValue("separadas");
    await waitFor(() => expect(screen.queryByText("0.47")).not.toBeInTheDocument());
  });

  it("shows source-matched age percentiles and E/TRIV consultation instead of color classification", async () => {
    function Example() {
      const [measurements, change] = useState<Record<string, string>>({ ...measured, E_TRIV: "0.55" });
      return <ReferenciaComparison especie="Canina" idade="15 anos" peso={10} medidas={measurements}
        onMedidaChange={(key, value) => change((previous) => parseStoredEchoMeasurements({ ...previous, [key]: value }))} />;
    }
    render(<Example />);
    fireEvent.change(screen.getByLabelText("Ondas transmitrais E/A"), { target: { value: "separadas" } });
    const acquisition = screen.getByLabelText("Aquisição transmitral e TRIV");
    fireEvent.change(acquisition, { target: { value: "canino_nao_sedado_pw_apical_schober_ecg" } });
    const aWave = await screen.findByText("P10–P90: 0,45–0,78 m/s");
    expect(aWave.closest("div.border")).toHaveClass("bg-white");
    expect(await screen.findByText("P10–P90: 41–73 ms")).toBeInTheDocument();
    fireEvent.change(acquisition, { target: { value: "canino_nao_sedado_pw_apical_schober_clique" } });
    const diagnostics = await screen.findByText("Consultar cortes por cardiopatia");
    expect(diagnostics.closest("div.border")).toHaveClass("bg-white");
    expect(diagnostics.closest("div.border")).toHaveTextContent("2,50 em 45 cães");
    expect(diagnostics.closest("div.border")).toHaveTextContent("1,88 em 18 cães");
    expect(screen.queryByText("P10–P90: 41–73 ms")).not.toBeInTheDocument();
  });

  it("starts unknown and asks only relevant acquisition domains", () => {
    const change = vi.fn();
    const view = render(<EchoDiastolicProtocol especie="Cão" medidas={{ Onda_E: ".47" }} onMedidaChange={change} />);
    expect(screen.getByLabelText("Aquisição transmitral e TRIV")).toHaveValue("");
    expect(screen.getByLabelText("Ondas transmitrais E/A")).toHaveValue("");
    expect(screen.queryByLabelText("Técnica e sítio do Doppler tecidual")).not.toBeInTheDocument();
    expect(screen.getByText(/Ao selecionar o protocolo/)).toHaveTextContent("55 e 171 bpm");
    expect(screen.getByText(/Ao selecionar o protocolo/)).toHaveTextContent("pontas dos folhetos mitrais");
    expect(change).not.toHaveBeenCalled();
    view.rerender(<EchoDiastolicProtocol especie="Canina" medidas={{ e_doppler: ".07" }} onMedidaChange={change} />);
    expect(screen.queryByLabelText("Aquisição transmitral e TRIV")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Técnica e sítio do Doppler tecidual")).toHaveValue("");
    expect(screen.getByText(/Confirme paciente não sedado/)).toHaveTextContent("amostra de 5 mm");
  });
  it.each(["Dogfish", "Caniniforme", ""])("hides irrelevant or unknown species: %s", (species) => {
    render(<EchoDiastolicProtocol especie={species} medidas={measured} onMedidaChange={vi.fn()} />);
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
  });
  it("exposes the manually selected Maltese cohort for a compatible young dog after reload", async () => {
    function Example({ breed }: { breed?: string }) {
      const [measurements, setMeasurements] = useState<Record<string, string>>({
        ...measured, Diastolica_metodo: "canino_nao_sedado_pw_apical", Diastolica_ondas: "separadas", TDI_ondas: "separadas",
      });
      return <ReferenciaComparison especie="Canina" idade="8 meses" peso={4} raca={breed} medidas={measurements}
        onMedidaChange={(key, value) => setMeasurements((previous) => parseStoredEchoMeasurements({ ...previous, [key]: value }))} />;
    }
    const view = render(<Example />);
    const selector = screen.getByLabelText("Técnica e sítio do Doppler tecidual");
    expect(screen.getByRole("option", { name: /Maltês, 7–67 meses/ })).toBeInTheDocument();
    expect(screen.getByText(/raça cadastrada compatível/)).toBeInTheDocument();
    fireEvent.change(selector, { target: { value: TSAI_TDI_METHOD } });
    expect(selector).toHaveValue(TSAI_TDI_METHOD);
    expect(screen.queryByText("0,0804 ± 0,0122 m/s")).not.toBeInTheDocument();
    view.rerender(<Example breed="Maltês" />);
    const velocity = await screen.findByText("0,0804 ± 0,0122 m/s");
    expect(velocity.closest("div.border")).toHaveClass("bg-white");
    expect(velocity.closest("div.border")).toHaveTextContent("Média ± DP publicada");
    expect(screen.getByText("9,13 ± 1,86")).toBeInTheDocument();
    view.rerender(<Example breed="SRD" />);
    expect(screen.queryByText("0,0804 ± 0,0122 m/s")).not.toBeInTheDocument();
    expect(selector).toHaveValue(TSAI_TDI_METHOD);
  });
  it("uses real selectors, survives serialization/reload and keeps fusion domains independent with current age/weight and no catalogue", async () => {
    let live: Record<string, string> = {};
    function Example() {
      const [measurements, setMeasurements] = useState<Record<string, string>>(measured);
      live = measurements;
      return <>
        <ReferenciaComparison especie="Cão" idade="5 anos" peso={10} medidas={measurements}
          onMedidaChange={(key, value) => setMeasurements((previous) => ({ ...previous, [key]: value }))} />
        <button onClick={() => setMeasurements(parseStoredEchoMeasurements(JSON.parse(JSON.stringify(measurements))))}>Recarregar registro sintético</button>
      </>;
    }
    render(<Example />);
    expect(screen.getByLabelText("Aquisição transmitral e TRIV")).toHaveValue("");
    fireEvent.change(screen.getByLabelText("Aquisição transmitral e TRIV"), { target: { value: "canino_2a6_anos_nao_sedado_pw_apical_fim_fluxo" } });
    fireEvent.change(screen.getByLabelText("Ondas transmitrais E/A"), { target: { value: "separadas" } });
    fireEvent.change(screen.getByLabelText("Técnica e sítio do Doppler tecidual"), { target: { value: "canino_pw_anel_septal_choi" } });
    fireEvent.change(screen.getByLabelText("Ondas teciduais e'/a'"), { target: { value: "separadas" } });
    const interval = await screen.findByText("IR95%: 0,51-1,10 m/s");
    expect(interval.closest("div.border")).toHaveClass("bg-white");
    expect(interval.closest("div.border")).toHaveTextContent("Dados descritivos; sem classificação automática");
    const descriptive = await screen.findByText("0,0658 ± 0,0181 m/s");
    expect(descriptive.closest("div.border")).toHaveClass("bg-white");
    expect(descriptive.closest("div.border")).toHaveTextContent("Média ± DP publicada");
    expect(screen.getByText("80 ± 9 ms")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Ondas transmitrais E/A"), { target: { value: "fundidas" } });
    await waitFor(() => expect(screen.queryByText("0.47")).not.toBeInTheDocument());
    expect(await screen.findByText("0,0658 ± 0,0181 m/s")).toBeInTheDocument();
    expect(screen.getAllByText("Ondas E/A fundidas").length).toBeGreaterThan(1);
    fireEvent.click(screen.getByText("Recarregar registro sintético"));
    expect(screen.getByLabelText("Ondas transmitrais E/A")).toHaveValue("fundidas");
    expect(screen.getByLabelText("Ondas teciduais e'/a'")).toHaveValue("separadas");
    expect(screen.getByLabelText("Técnica e sítio do Doppler tecidual")).toHaveValue("canino_pw_anel_septal_choi");
    expect(live).toMatchObject({ ...measured, Diastolica_metodo: "canino_2a6_anos_nao_sedado_pw_apical_fim_fluxo", Diastolica_ondas: "fundidas", TDI_ondas: "separadas" });
    expect(parseStoredEchoMeasurements({ Diastolica_metodo: "canino_inferido", TDI_metodo: "PW_lateral" })).toEqual({});
  });
});


describe("invalidated wave review remains visible", () => {
  it.each(["edit", "import"])("requires reconfirmation in the real selector after %s and reload", async (action) => {
    const original = { ...measured, Diastolica_metodo: "canino_2a6_anos_nao_sedado_pw_apical_fim_fluxo", Diastolica_ondas: "fundidas", TDI_metodo: "canino_pw_anel_septal_choi", TDI_ondas: "separadas" };
    const changed = action === "edit" ? updateEchoMeasurement(original, "Onda_E", "1.10") : mergeImportedEchoMeasurements(original, { Onda_E: "1.10" });
    const change = vi.fn();
    render(<EchoDiastolicProtocol especie="Canina" medidas={parseStoredEchoMeasurements(JSON.parse(JSON.stringify(changed)))} onMedidaChange={change} />);
    expect(screen.getByLabelText("Ondas transmitrais E/A")).toHaveValue("nao_confirmadas");
    expect(screen.getByRole("option", { name: "Separação a reconfirmar" })).toBeInTheDocument();
    expect(screen.getByLabelText("Ondas teciduais e'/a'")).toHaveValue("separadas");
    fireEvent.change(screen.getByLabelText("Ondas transmitrais E/A"), { target: { value: "separadas" } });
    expect(change).toHaveBeenCalledExactlyOnceWith("Diastolica_ondas", "separadas");
  });
});
