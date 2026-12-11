import {
  formatCurrency,
  formatHours,
  type MonthlyAgendaResult,
} from "@/lib/simulator";

interface AgendaSummaryProps {
  result: MonthlyAgendaResult;
}

export default function AgendaSummary({ result }: AgendaSummaryProps) {
  const hasGap = result.uncoveredHours > 0;
  const hasSurplus = result.surplusHours > 0;
  const balanceLabel = hasGap
    ? "Horas a cobrir"
    : hasSurplus
      ? "Horas acima da necessidade"
      : "Saldo mensal";
  const balance = hasGap ? result.uncoveredHours : result.surplusHours;

  return (
    <section className="agenda-summary" aria-labelledby="agenda-summary-title" aria-live="polite">
      <div className="agenda-summary__heading">
        <div>
          <p className="schedule-board__kicker">CÁLCULO DEMONSTRATIVO</p>
          <h4 id="agenda-summary-title">Resumo do mês</h4>
        </div>
        <span>{formatHours(result.estimatedOpeningDays)} dias abertos estimados</span>
      </div>

      <div className="agenda-summary__metrics">
        <div className="agenda-metric">
          <span>Necessidade estimada</span>
          <strong>{formatHours(result.requiredHours)}<small>h</small></strong>
        </div>
        <div className="agenda-metric">
          <span>Horas na agenda</span>
          <strong>{formatHours(result.scheduledHours)}<small>h</small></strong>
        </div>
        <div className={`agenda-metric ${hasGap ? "agenda-metric--warning" : "agenda-metric--balance"}`}>
          <span>{balanceLabel}</span>
          <strong>{formatHours(balance)}<small>h</small></strong>
        </div>
      </div>

      {hasGap ? (
        <div className="agenda-costs">
          <p>Referência proporcional de salário bruto para as horas descobertas</p>
          <div className="agenda-costs__grid">
            {result.salaryEstimates.map((estimate) => (
              <div className="agenda-cost" key={estimate.weeklyHours}>
                <span>{estimate.weeklyHours}h semanais</span>
                <strong>{formatCurrency(estimate.amount)}</strong>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <p className="agenda-summary__covered">
          A agenda cobre a necessidade estimada para este mês.
        </p>
      )}

      <p className="agenda-summary__note">
        A necessidade mensal é estimada proporcionalmente aos dias de funcionamento por semana definidos no simulador.
        O valor salarial não inclui encargos.
      </p>
    </section>
  );
}
