import { describe, expect, it } from "vitest";
import { criarEcocardiogramaEstruturadoInicial, criarQualitativaEcoLegadaVazia } from "./ecocardiograma-estruturado";
import { clinicalSourceUrl, createClinicalReviewSnapshot } from "./echo-clinical-review";

describe("contexto efetivo do copiloto clínico", () => {
  it("exclui identidade e frases de um estruturado inativo, preservando unidades e texto oficial", () => {
    const patient = { nome: "Paciente privado", tutor: "Pessoa privada", especie: "Canina", raca: "SRD", idade: "8 anos", data_exame: "2026-10-02" };
    const snapshot = createClinicalReviewSnapshot({
      patient, weightKg: 7, measurements: { DIVEd: "2.4", unidade_confirmada_DIVEd: "cm" },
      structured: { ...criarEcocardiogramaEstruturadoInicial(), textos: { valva_mitral: "Texto do preset inativo.", conclusao: "Conclusão inativa." } },
      qualitative: { ...criarQualitativaEcoLegadaVazia(), valvas: "Achado revisado pelo veterinário." },
      conclusion: "Conclusão efetiva.", observations: "Condição do exame.", header: { fc: "120", ritmo: "Regular", estado: "Alerta" },
    });
    expect(snapshot.current_fields).toEqual({ conclusao: "Conclusão efetiva." });
    expect(snapshot.current_measurements).toEqual({ DIVEd: "2.4", unidade_confirmada_DIVEd: "cm" });
    expect(snapshot.report_context.descriptive_text).toContain("Achado revisado");
    expect(JSON.stringify(snapshot)).not.toMatch(/privad|preset inativo|Conclusão inativa/);
    expect(snapshot.exam_context).toEqual({ species: "Canina", breed: "SRD", age: "8 anos", weight_kg: 7 });
  });

  it("aceita somente links web de fontes", () => {
    expect(clinicalSourceUrl("https://doi.org/10.0000/example")).toBe("https://doi.org/10.0000/example");
    expect(clinicalSourceUrl("javascript:alert(1)")).toBeUndefined();
    expect(clinicalSourceUrl("file:///private/example")).toBeUndefined();
  });
});
