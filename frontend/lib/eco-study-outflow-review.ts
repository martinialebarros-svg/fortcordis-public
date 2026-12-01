import type { DadosExameImportados } from "./xml-import";

const AORTIC_FIELDS = ["Vmax_aorta", "Grad_aorta"];
const LVOT_FIELDS = ["Vmax_VSVE", "Grad_VSVE"];

export function hasImportedLvot(data: DadosExameImportados): boolean {
  return LVOT_FIELDS.some((field) => Object.hasOwn(data.medidas, field)) ||
    (data.medidas_extraidas || []).some((item) => LVOT_FIELDS.includes(item.campo));
}

/** Called only after the operator explicitly selects the acquisition site. */
export function directAorticImportToLvot(data: DadosExameImportados): DadosExameImportados | null {
  if (hasImportedLvot(data)) return null;
  const medidas = { ...data.medidas };
  for (const field of AORTIC_FIELDS) {
    for (const suffix of ["", "_origem", "_rotulo_origem"]) {
      const key = `${field}${suffix}`;
      if (!Object.hasOwn(medidas, key)) continue;
      medidas[key.replace("_aorta", "_VSVE")] = medidas[key];
      delete medidas[key];
    }
  }
  return {
    ...data,
    medidas,
    medidas_extraidas: data.medidas_extraidas?.map((item) => AORTIC_FIELDS.includes(item.campo)
      ? { ...item, campo: item.campo.replace("_aorta", "_VSVE"),
        rotulo: item.campo === "Vmax_aorta" ? "Vmax via de saída VE" : "Gradiente via de saída VE" }
      : item),
  };
}
