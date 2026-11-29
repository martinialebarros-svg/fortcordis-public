"use client";

import { isCanineEchoSpecies, isFelineEchoSpecies } from "@/lib/echo-species";
import { isFelinePediatricContext } from "@/lib/echo-feline-pediatric-reference";

type Props = {
  especie?: string; idade?: string | null; medidas: Record<string, string>;
  onMedidaChange: (key: string, value: string) => void;
};

export function EchoSupplementalProtocol({ especie, idade, medidas, onMedidaChange }: Props) {
  const present = (key: string) => String(medidas[key] ?? "").trim() !== "";
  const feline = isFelineEchoSpecies(especie) && !isFelinePediatricContext(especie, idade);
  const canine = isCanineEchoSpecies(especie);
  const tapse = feline && present("TAPSE");
  const mapse = feline && present("MAPSE");
  const atrial = feline && (present("Fracao_encurtamento_AE") || (present("AE_diametro_max") && present("AE_diametro_min")));
  const atrialDiameter = feline && present("AE_diametro_max");
  const pulmonary = canine && present("Vmax_pulmonar");
  if (!tapse && !mapse && !atrial && !atrialDiameter && !pulmonary) return null;
  const select = (key: string, label: string, options: [string, string][]) => <div>
    <label htmlFor={`supplemental-${key}`} className="mb-1 block text-sm font-medium text-blue-900">{label}</label>
    <select id={`supplemental-${key}`} value={medidas[key] || ""}
      onChange={(event) => onMedidaChange(key, event.target.value)}
      className="w-full rounded border border-blue-200 bg-white p-2 text-sm text-gray-900">
      <option value="">Método não confirmado</option>
      {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
      <option value="outro">Outro método ou população</option>
    </select>
  </div>;
  return <section aria-label="Protocolos das referências complementares" className="space-y-3 rounded-lg bg-blue-50 p-3 text-left">
    <p className="text-sm font-semibold text-blue-900">Referências complementares · confirmar aquisição</p>
    {tapse && select("TAPSE_metodo", "TAPSE felino", [
      ["felino_modo_m_anatomico_apical", "Modo M anatômico, apical esquerdo de 4 câmaras — Spalla (2017)"],
    ])}
    {mapse && select("MAPSE_metodo", "MAPSE felino · sítio do anel", [
      ["felino_modo_m_anatomico_apical_lateral", "Modo M anatômico, anel lateral / parede livre — Spalla (2017)"],
      ["felino_modo_m_anatomico_apical_septal", "Modo M anatômico, anel septal — Spalla (2017)"],
    ])}
    {(tapse || mapse) && <p className="text-xs text-blue-800">Spalla: modo M anatômico na vista apical esquerda de 4 câmaras, cursor paralelo à parede correspondente, convenção leading edge e média de 5 ciclos. Consulta descritiva de gatos adultos de 3,7–5,2 kg; a fonte não especifica sedação.</p>}
    {atrialDiameter && select("AE_diametro_metodo", "Diâmetro máximo do AE · técnica", [
      ["2d_eixo_longo_fim_sistole", "2D, eixo longo paraesternal direito de 4 câmaras, fim da sístole"],
    ])}
    {atrialDiameter && <p className="text-xs text-blue-800">Machado: dimensão máxima antes da abertura mitral, bordas internas e média de 3 ciclos. Mediana e intervalo interquartil de 40 controles adultos, sem limites individuais de normalidade.</p>}
    {atrial && select("AE_funcao_metodo", "Fração de encurtamento do AE · técnica dos diâmetros", [
      ["felino_modo_m_eixo_curto", "Modo M, eixo curto paraesternal direito — Machado (2024)"],
      ["felino_2d_eixo_longo", "2D, eixo longo paraesternal direito de 4 câmaras — Machado (2024)"],
    ])}
    {atrial && <p className="text-xs text-blue-800">Confirme que os diâmetros máximo e mínimo foram obtidos pela mesma técnica selecionada, bordas internas (inner edge) e média de 3 ciclos. Machado: média ± DP de 40 controles adultos; não é intervalo individual. A fonte não especifica sedação.</p>}
    {pulmonary && select("Pulmonar_fluxo_metodo", "Fluxo pulmonar canino", [
      ["petrus2010_pw_esquerda_cranial", "PW paraesternal esquerda cranial, intrapulmonar próximo às cúspides — Petrus (2010)"],
    ])}
    {pulmonary && <p className="text-xs text-blue-800">Confirme paciente não sedado, amostra intrapulmonar próxima às cúspides, média de 3–5 ciclos e correção angular quando necessária. População: 2–7 anos e 4,4–33,3 kg. Não aplicar a CW nem à medida da via de saída do VD em outro local.</p>}
    <p className="text-xs text-blue-800">Idade e peso são conferidos nos dados do paciente. Médias ± DP permanecem sem cores de normalidade.</p>
  </section>;
}
