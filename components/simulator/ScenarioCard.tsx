import Icon from "@/components/ui/Icon";
import { formatCurrency, formatHours, type ScenarioResult } from "@/lib/simulator";

interface ScenarioCardProps {
  result: ScenarioResult;
  isHighlighted?: boolean;
}

const scenarioTitles: Record<ScenarioResult["weeklyHours"], string> = {
  44: "Referência atual",
  42: "Etapa de transição",
  40: "Etapa final",
};

export default function ScenarioCard({ result, isHighlighted = false }: ScenarioCardProps) {
  const hasGap = result.uncoveredHours > 0;
  const hasSpare = result.spareHours > 0;
  const coveragePercent =
    result.requiredWeeklyHours > 0
      ? Math.min(100, (result.availableWeeklyHours / result.requiredWeeklyHours) * 100)
      : 100;

  const statusLabel = hasGap
    ? `Faltam ${formatHours(result.uncoveredHours)}h/sem`
    : hasSpare
      ? `Folga de ${formatHours(result.spareHours)}h/sem`
      : "Cobertura exata";

  return (
    <article className={`scenario-card ${isHighlighted ? "scenario-card--highlighted" : ""}`}>
      <div className="scenario-card__top">
        <div>
          <p className="scenario-card__eyebrow">{scenarioTitles[result.weeklyHours]}</p>
          <h3>
            {result.weeklyHours}h<small> / semana</small>
          </h3>
        </div>
        <span className={`badge ${hasGap ? "badge--warning" : "badge--success"}`}>
          {statusLabel}
        </span>
      </div>

      <div className="scenario-card__capacity">
        <div>
          <span>Capacidade</span>
          <strong>{formatHours(result.availableWeeklyHours)}h</strong>
        </div>
        <div>
          <span>Necessidade</span>
          <strong>{formatHours(result.requiredWeeklyHours)}h</strong>
        </div>
      </div>

      <div
        className="progress-bar"
        role="progressbar"
        aria-label={`Cobertura da equipe para ${result.weeklyHours} horas semanais`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(coveragePercent)}
      >
        <span
          className={`progress-bar__fill ${hasGap ? "progress-bar__fill--warning" : "progress-bar__fill--success"}`}
          style={{ width: `${coveragePercent}%` }}
        />
      </div>

      <div className="scenario-card__capacity">
        <span>
          <Icon name="users" size={14} /> {formatHours(result.fullTimeEquivalent)} equiv.
        </span>
        <span>Hora: {formatCurrency(result.hourlyReference)}</span>
      </div>

      <div className="scenario-card__estimate">
        {hasGap ? (
          <>
            <span>Salário bruto proporcional estimado</span>
            <strong>{formatCurrency(result.grossSalaryEquivalent)} / mês</strong>
            {result.chargesPercentApplied > 0 ? (
              <small>
                Com +{result.chargesPercentApplied}% encargos didáticos:{" "}
                {formatCurrency(result.estimatedWithCharges)} / mês
              </small>
            ) : null}
          </>
        ) : (
          <>
            <span>Estimativa salarial</span>
            <strong>Sem déficit de horas</strong>
            <small>Divisor didático: {result.divisor}</small>
          </>
        )}
      </div>
    </article>
  );
}
