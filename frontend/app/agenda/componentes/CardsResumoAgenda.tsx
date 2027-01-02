"use client";

// Cartões com os totais de agendamentos por situação.
// Antes ficava dentro de app/agenda/page.tsx; o texto do bloco e o mesmo.



export type CardsResumoAgendaProps = {
  stats: { total: number; agendado: number; reservado: number; confirmado: number; emAtendimento: number; realizado: number; cancelado: number; };
};

export default function CardsResumoAgenda({
  stats,
}: CardsResumoAgendaProps) {
  return (
    <>
      <div className="fc-agenda-stats">
        <div className="fc-agenda-stat fc-agenda-stat-ink">
          <div className="fc-agenda-stat-value">{stats.total}</div>
          <div className="fc-agenda-stat-label">Total</div>
        </div>
        <div className="fc-agenda-stat fc-agenda-stat-sky">
          <div className="fc-agenda-stat-value">{stats.agendado}</div>
          <div className="fc-agenda-stat-label">Agendados</div>
        </div>
        <div className="fc-agenda-stat fc-agenda-stat-amber">
          <div className="fc-agenda-stat-value">{stats.reservado}</div>
          <div className="fc-agenda-stat-label">Reservados</div>
        </div>
        <div className="fc-agenda-stat fc-agenda-stat-vital">
          <div className="fc-agenda-stat-value">{stats.confirmado}</div>
          <div className="fc-agenda-stat-label">Confirmados</div>
        </div>
        <div className="fc-agenda-stat fc-agenda-stat-gold">
          <div className="fc-agenda-stat-value">{stats.emAtendimento}</div>
          <div className="fc-agenda-stat-label">Em atendimento</div>
        </div>
        <div className="fc-agenda-stat fc-agenda-stat-emerald">
          <div className="fc-agenda-stat-value">{stats.realizado}</div>
          <div className="fc-agenda-stat-label">Realizados</div>
        </div>
        <div className="fc-agenda-stat fc-agenda-stat-cordis">
          <div className="fc-agenda-stat-value">{stats.cancelado}</div>
          <div className="fc-agenda-stat-label">Cancelados</div>
        </div>
      </div>
    </>
  );
}
