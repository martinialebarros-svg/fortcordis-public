"use client";

// Aba Empresa, Jornada da Agenda: regras de rota e oferta.
// Antes ficava dentro de app/configuracoes/page.tsx; o texto do bloco e o mesmo.


import {
  AgendaRotaClinicOverrideConfig,
  AgendaRotaRegrasConfig,
  formatarDiasAFrenteInput,
} from "@/lib/agenda-route-rules";
import type {
  AgendaRotaBaseConfig,
  AgendaRotaFallbackPolicyConfig,
  AgendaRotaRenderingPolicyConfig,
  AgendaRotaRoutePolicyConfig,
  AgendaRotaThresholdsConfig,
} from "@/lib/agenda-route-rules";

type JornadaRegrasRotaProps = {
  agendaRotaRegrasAtual: AgendaRotaRegrasConfig;
  somenteLeituraAgenda: boolean;
  atualizarRegraRotaBase: (campo: keyof AgendaRotaBaseConfig, valor: string) => void;
  atualizarRegraPrimeiroAtendimentoCidade: (cidade: string | number, horario: string) => void;
  atualizarRegraRenderizacaoAgenda: (campo: keyof AgendaRotaRenderingPolicyConfig, valor: string | number | boolean) => void;
  atualizarRegraRotaThreshold: (campo: keyof AgendaRotaThresholdsConfig, valor: number) => void;
  atualizarRegraRotaPolicy: (campo: keyof AgendaRotaRoutePolicyConfig, valor: string | number | boolean) => void;
  atualizarRegraRotaOfferDias: (campo: "default_first_offer_days_ahead" | "distant_low_frequency_first_offer_days_ahead" | "emergency_first_offer_days_ahead", valor: string) => void;
  atualizarRegraRotaOfferBool: (campo: "allow_d2_if_anchor_exists", valor: boolean) => void;
  atualizarRegraRotaFallback: (campo: keyof AgendaRotaFallbackPolicyConfig, valor: number | boolean) => void;
  adicionarOverrideRota: () => void;
  atualizarOverrideRota: (index: number, campo: keyof AgendaRotaClinicOverrideConfig, valor: string | boolean) => void;
  removerOverrideRota: (index: number) => void;
};

export default function JornadaRegrasRota({ agendaRotaRegrasAtual, somenteLeituraAgenda, atualizarRegraRotaBase, atualizarRegraPrimeiroAtendimentoCidade, atualizarRegraRenderizacaoAgenda, atualizarRegraRotaThreshold, atualizarRegraRotaPolicy, atualizarRegraRotaOfferDias, atualizarRegraRotaOfferBool, atualizarRegraRotaFallback, adicionarOverrideRota, atualizarOverrideRota, removerOverrideRota }: JornadaRegrasRotaProps) {
  return (
    <>
      <div className="border border-gray-200 rounded-lg p-4 mt-4 space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-gray-800">Regras de rota e oferta</h3>
          <p className="text-xs text-gray-500 mt-1">
            Ajuste as regras de sugestao de horario para reduzir deslocamento e melhorar encaixe por regiao.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Nome da base</label>
            <input
              type="text"
              value={agendaRotaRegrasAtual.base.label || ""}
              disabled={somenteLeituraAgenda}
              onChange={(e) => atualizarRegraRotaBase("label", e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Endereco da base</label>
            <input
              type="text"
              value={agendaRotaRegrasAtual.base.address || ""}
              disabled={somenteLeituraAgenda}
              onChange={(e) => atualizarRegraRotaBase("address", e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">CEP da base</label>
            <input
              type="text"
              value={agendaRotaRegrasAtual.base.zip_code || ""}
              disabled={somenteLeituraAgenda}
              onChange={(e) => atualizarRegraRotaBase("zip_code", e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Latitude (opcional)</label>
              <input
                type="number"
                step="0.000001"
                value={agendaRotaRegrasAtual.base.lat ?? ""}
                disabled={somenteLeituraAgenda}
                onChange={(e) => atualizarRegraRotaBase("lat", e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Longitude (opcional)</label>
              <input
                type="number"
                step="0.000001"
                value={agendaRotaRegrasAtual.base.lng ?? ""}
                disabled={somenteLeituraAgenda}
                onChange={(e) => atualizarRegraRotaBase("lng", e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-teal-200 bg-teal-50 p-3 space-y-3">
          <div>
            <h4 className="text-sm font-semibold text-teal-950">Primeiro atendimento do dia</h4>
            <p className="mt-1 text-xs text-teal-900">
              O primeiro horario parte da abertura da agenda somada ao trajeto desde a base e a margem segura. Hoje, considera tambem a hora atual. As cidades abaixo exigem seus horarios minimos quando forem posteriores a esse calculo.
            </p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {([
              ["caucaia", "Caucaia"],
              ["maracanau", "Maracanaú"],
              ["eusebio", "Eusébio"],
              ["itaitinga", "Itaitinga"],
            ] as const).map(([cidade, nome]) => (
              <div key={cidade}>
                <label className="block text-xs font-medium text-teal-950 mb-1" htmlFor={`agenda-primeiro-${cidade}`}>
                  {nome} a partir de
                </label>
                <input
                  id={`agenda-primeiro-${cidade}`}
                  type="time"
                  value={agendaRotaRegrasAtual.route_policy.first_appointment_city_floors[cidade]}
                  disabled={somenteLeituraAgenda}
                  onChange={(e) => atualizarRegraPrimeiroAtendimentoCidade(cidade, e.target.value)}
                  className="w-full px-3 py-2 border border-teal-300 rounded-lg"
                />
              </div>
            ))}
          </div>
        </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            <div className="md:col-span-2 lg:col-span-3 border border-gray-200 rounded-lg p-3 bg-gray-50">
              <h4 className="text-sm font-semibold text-gray-800">Renderizacao das grades da agenda</h4>
              <p className="text-xs text-gray-500 mt-1 mb-3">
                Define o periodo exibido nas visoes de grade e o tamanho de cada slot (Agenda panoramica e FullCalendar).
              </p>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <label className="inline-flex items-center gap-2 px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 md:col-span-2">
                  <input
                    type="checkbox"
                    checked={agendaRotaRegrasAtual.rendering_policy.use_custom_window}
                    disabled={somenteLeituraAgenda}
                    onChange={(e) =>
                      atualizarRegraRenderizacaoAgenda("use_custom_window", e.target.checked)
                    }
                    className="w-4 h-4 text-teal-600"
                  />
                  Usar periodo fixo de renderizacao
                </label>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Inicio da grade</label>
                  <input
                    type="time"
                    value={agendaRotaRegrasAtual.rendering_policy.window_start}
                    disabled={
                      somenteLeituraAgenda || !agendaRotaRegrasAtual.rendering_policy.use_custom_window
                    }
                    onChange={(e) =>
                      atualizarRegraRenderizacaoAgenda("window_start", e.target.value)
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg disabled:bg-gray-100 disabled:text-gray-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Fim da grade</label>
                  <input
                    type="time"
                    value={agendaRotaRegrasAtual.rendering_policy.window_end}
                    disabled={
                      somenteLeituraAgenda || !agendaRotaRegrasAtual.rendering_policy.use_custom_window
                    }
                    onChange={(e) =>
                      atualizarRegraRenderizacaoAgenda("window_end", e.target.value)
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg disabled:bg-gray-100 disabled:text-gray-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    Tamanho do slot (min)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={120}
                    step={5}
                    value={agendaRotaRegrasAtual.rendering_policy.slot_interval_min}
                    disabled={somenteLeituraAgenda}
                    onChange={(e) =>
                      atualizarRegraRenderizacaoAgenda(
                        "slot_interval_min",
                        Number(e.target.value || 0)
                      )
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Ancora proxima (min)</label>
            <input
              type="number"
              min={1}
              max={240}
              value={agendaRotaRegrasAtual.thresholds.nearby_anchor_max_travel_min}
              disabled={somenteLeituraAgenda}
              onChange={(e) =>
                atualizarRegraRotaThreshold(
                  "nearby_anchor_max_travel_min",
                  Number(e.target.value || 0)
                )
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Clinica distante da base (min)</label>
            <input
              type="number"
              min={1}
              max={360}
              value={agendaRotaRegrasAtual.thresholds.distant_clinic_min_travel_from_base_min}
              disabled={somenteLeituraAgenda}
              onChange={(e) =>
                atualizarRegraRotaThreshold(
                  "distant_clinic_min_travel_from_base_min",
                  Number(e.target.value || 0)
                )
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Baixa frequencia (agend. 30d)</label>
            <input
              type="number"
              min={0}
              max={60}
              value={agendaRotaRegrasAtual.thresholds.low_frequency_max_bookings_30d}
              disabled={somenteLeituraAgenda}
              onChange={(e) =>
                atualizarRegraRotaThreshold(
                  "low_frequency_max_bookings_30d",
                  Number(e.target.value || 0)
                )
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Desvio maximo insercao (min)</label>
            <input
              type="number"
              min={0}
              max={360}
              value={agendaRotaRegrasAtual.thresholds.max_insertion_detour_min}
              disabled={somenteLeituraAgenda}
              onChange={(e) =>
                atualizarRegraRotaThreshold(
                  "max_insertion_detour_min",
                  Number(e.target.value || 0)
                )
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">
              Deslocamento maximo entre atendimentos (min)
            </label>
            <input
              type="number"
              min={0}
              max={360}
              value={agendaRotaRegrasAtual.thresholds.max_neighbor_travel_min}
              disabled={somenteLeituraAgenda}
              onChange={(e) =>
                atualizarRegraRotaThreshold(
                  "max_neighbor_travel_min",
                  Number(e.target.value || 0)
                )
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Margem segura deslocamento (min)</label>
            <input
              type="number"
              min={0}
              max={120}
              value={agendaRotaRegrasAtual.thresholds.safe_margin_min}
              disabled={somenteLeituraAgenda}
              onChange={(e) =>
                atualizarRegraRotaThreshold("safe_margin_min", Number(e.target.value || 0))
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Intervalo entre pacientes na mesma clínica (min)</label>
            <input
              type="number"
              min={0}
              max={120}
              value={agendaRotaRegrasAtual.thresholds.same_location_transition_min}
              disabled={somenteLeituraAgenda}
              onChange={(e) => atualizarRegraRotaThreshold("same_location_transition_min", Number(e.target.value || 0))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
            />
            <p className="mt-1 text-xs text-gray-500">Tempo entre atendimentos no mesmo local. Não altera a duração do serviço nem a margem de deslocamento.</p>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Inicio da janela fim de rota</label>
            <input
              type="time"
              value={agendaRotaRegrasAtual.route_policy.end_of_route_window_start}
              disabled={somenteLeituraAgenda}
              onChange={(e) => atualizarRegraRotaPolicy("end_of_route_window_start", e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
            />
          </div>
        </div>

        <div className="rounded-lg border border-teal-200 bg-teal-50 p-3">
          <label className="inline-flex items-center gap-2 text-sm font-semibold text-gray-800">
            <input
              type="checkbox"
              checked={agendaRotaRegrasAtual.route_policy.regional_transition_enabled}
              disabled={somenteLeituraAgenda}
              onChange={(e) => atualizarRegraRotaPolicy("regional_transition_enabled", e.target.checked)}
              className="h-4 w-4 text-teal-600"
            />
            Permitir uma transição regional por dia
          </label>
          <p className="mt-1 text-xs text-gray-600">
            Permite um único deslocamento acima do limite normal de {agendaRotaRegrasAtual.thresholds.max_neighbor_travel_min} min,
            com tempo de viagem e margem reservados. Os demais trechos seguem o limite normal.
          </p>
          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <label htmlFor="transicao-regional-deslocamento" className="mb-1 block text-xs font-medium text-gray-600">
                Viagem máxima da transição (min)
              </label>
              <input
                id="transicao-regional-deslocamento"
                type="number"
                min={1}
                max={50}
                value={agendaRotaRegrasAtual.route_policy.regional_transition_max_travel_min}
                disabled={somenteLeituraAgenda || !agendaRotaRegrasAtual.route_policy.regional_transition_enabled}
                onChange={(e) => atualizarRegraRotaPolicy("regional_transition_max_travel_min", Number(e.target.value || 0))}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 disabled:bg-gray-100 disabled:text-gray-400"
              />
            </div>
            <div>
              <label htmlFor="transicao-regional-margem" className="mb-1 block text-xs font-medium text-gray-600">
                Margem total além da viagem (min)
              </label>
              <input
                id="transicao-regional-margem"
                type="number"
                min={15}
                max={120}
                value={agendaRotaRegrasAtual.route_policy.regional_transition_margin_min}
                disabled={somenteLeituraAgenda || !agendaRotaRegrasAtual.route_policy.regional_transition_enabled}
                onChange={(e) => atualizarRegraRotaPolicy("regional_transition_margin_min", Number(e.target.value || 0))}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 disabled:bg-gray-100 disabled:text-gray-400"
              />
            </div>
          </div>
          <p className="mt-2 text-xs text-gray-600">
            Limite fixo de uma transição por dia, com viagem de até 50 min e margem mínima de 15 min.
            A recorrência considera os últimos 60 dias para priorizar clínicas, sem excluir as demais.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">
              Oferta padrao (dias a frente)
            </label>
            <input
              type="text"
              value={formatarDiasAFrenteInput(
                agendaRotaRegrasAtual.offer_policy.default_first_offer_days_ahead
              )}
              disabled={somenteLeituraAgenda}
              onChange={(e) =>
                atualizarRegraRotaOfferDias("default_first_offer_days_ahead", e.target.value)
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              placeholder="Ex.: 2"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">
              Oferta distantes/baixa freq. (dias)
            </label>
            <input
              type="text"
              value={formatarDiasAFrenteInput(
                agendaRotaRegrasAtual.offer_policy.distant_low_frequency_first_offer_days_ahead
              )}
              disabled={somenteLeituraAgenda}
              onChange={(e) =>
                atualizarRegraRotaOfferDias(
                  "distant_low_frequency_first_offer_days_ahead",
                  e.target.value
                )
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              placeholder="Ex.: 3, 4"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">
              Emergencia (dias a frente)
            </label>
            <input
              type="text"
              value={formatarDiasAFrenteInput(
                agendaRotaRegrasAtual.offer_policy.emergency_first_offer_days_ahead
              )}
              disabled={somenteLeituraAgenda}
              onChange={(e) =>
                atualizarRegraRotaOfferDias("emergency_first_offer_days_ahead", e.target.value)
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              placeholder="Ex.: 1, 2"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          <label className="inline-flex items-center gap-2 px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-700">
            <input
              type="checkbox"
              checked={agendaRotaRegrasAtual.offer_policy.allow_d2_if_anchor_exists}
              disabled={somenteLeituraAgenda}
              onChange={(e) => atualizarRegraRotaOfferBool("allow_d2_if_anchor_exists", e.target.checked)}
              className="w-4 h-4 text-teal-600"
            />
            Permitir D+2 quando houver ancora
          </label>
          <label className="inline-flex items-center gap-2 px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-700">
            <input
              type="checkbox"
              checked={agendaRotaRegrasAtual.route_policy.prefer_near_base_at_end_of_route}
              disabled={somenteLeituraAgenda}
              onChange={(e) => atualizarRegraRotaPolicy("prefer_near_base_at_end_of_route", e.target.checked)}
              className="w-4 h-4 text-teal-600"
            />
            Priorizar proximas da base no fim da rota
          </label>
          <label className="inline-flex items-center gap-2 px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-700">
            <input
              type="checkbox"
              checked={agendaRotaRegrasAtual.route_policy.reject_clear_inefficiency}
              disabled={somenteLeituraAgenda}
              onChange={(e) => atualizarRegraRotaPolicy("reject_clear_inefficiency", e.target.checked)}
              className="w-4 h-4 text-teal-600"
            />
            Bloquear encaixe ineficiente
          </label>
          <label className="inline-flex items-center gap-2 px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-700">
            <input
              type="checkbox"
              checked={agendaRotaRegrasAtual.fallback_policy.suggest_alternative_slots_when_blocked}
              disabled={somenteLeituraAgenda}
              onChange={(e) =>
                atualizarRegraRotaFallback(
                  "suggest_alternative_slots_when_blocked",
                  e.target.checked
                )
              }
              className="w-4 h-4 text-teal-600"
            />
            Sugerir alternativas quando bloquear
          </label>
          <label className="inline-flex items-center gap-2 px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-700">
            <input
              type="checkbox"
              checked={agendaRotaRegrasAtual.fallback_policy.allow_extra_slot_start_or_end_route_for_emergency}
              disabled={somenteLeituraAgenda}
              onChange={(e) =>
                atualizarRegraRotaFallback(
                  "allow_extra_slot_start_or_end_route_for_emergency",
                  e.target.checked
                )
              }
              className="w-4 h-4 text-teal-600"
            />
            Permitir extra para emergencia
          </label>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Bonus perto da base</label>
              <input
                type="number"
                min={0}
                max={999}
                value={agendaRotaRegrasAtual.route_policy.bonus_near_base_score}
                disabled={somenteLeituraAgenda}
                onChange={(e) =>
                  atualizarRegraRotaPolicy("bonus_near_base_score", Number(e.target.value || 0))
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Penalty longe da base</label>
              <input
                type="number"
                min={0}
                max={999}
                value={agendaRotaRegrasAtual.route_policy.penalty_far_base_score}
                disabled={somenteLeituraAgenda}
                onChange={(e) =>
                  atualizarRegraRotaPolicy("penalty_far_base_score", Number(e.target.value || 0))
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </div>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-sm font-semibold text-gray-800">Overrides por clinica</h4>
            <button
              type="button"
              onClick={adicionarOverrideRota}
              disabled={somenteLeituraAgenda}
              className="px-3 py-1.5 text-xs bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              Adicionar override
            </button>
          </div>

          {agendaRotaRegrasAtual.clinic_overrides.length === 0 ? (
            <p className="text-sm text-gray-500">Nenhuma clinica com regra especifica.</p>
          ) : (
            <div className="space-y-3">
              {agendaRotaRegrasAtual.clinic_overrides.map((item, index) => (
                <div key={`override-${index}`} className="border border-gray-200 rounded-lg p-3">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Clinica</label>
                      <input
                        type="text"
                        value={item.clinic_name}
                        disabled={somenteLeituraAgenda}
                        onChange={(e) => atualizarOverrideRota(index, "clinic_name", e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">
                        Dias a frente (csv)
                      </label>
                      <input
                        type="text"
                        value={formatarDiasAFrenteInput(item.force_days_ahead)}
                        disabled={somenteLeituraAgenda}
                        onChange={(e) => atualizarOverrideRota(index, "force_days_ahead", e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                        placeholder="Ex.: 3, 4"
                      />
                    </div>
                    <div className="flex items-end justify-between gap-3">
                      <label className="inline-flex items-center gap-2 px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-700">
                        <input
                          type="checkbox"
                          checked={item.prefer_only_when_anchor_exists}
                          disabled={somenteLeituraAgenda}
                          onChange={(e) =>
                            atualizarOverrideRota(
                              index,
                              "prefer_only_when_anchor_exists",
                              e.target.checked
                            )
                          }
                          className="w-4 h-4 text-teal-600"
                        />
                        Exigir ancora proxima
                      </label>
                      <button
                        type="button"
                        disabled={somenteLeituraAgenda}
                        onClick={() => removerOverrideRota(index)}
                        className="px-3 py-2 text-xs text-red-600 border border-red-200 rounded-lg hover:bg-red-50"
                      >
                        Remover
                      </button>
                    </div>
                  </div>
                  <div className="mt-3">
                    <label className="block text-xs font-medium text-gray-600 mb-1">Observacao</label>
                    <input
                      type="text"
                      value={item.notes || ""}
                      disabled={somenteLeituraAgenda}
                      onChange={(e) => atualizarOverrideRota(index, "notes", e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
