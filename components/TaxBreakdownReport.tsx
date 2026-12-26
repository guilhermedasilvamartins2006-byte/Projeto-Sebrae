"use client";

import { useState } from "react";
import Icon from "@/components/ui/Icon";
import { formatCurrency } from "@/lib/simulator";
import {
  exportTaxReportToCsv,
  type EmployerCostBreakdown,
  type OvertimeAlternative,
  type TaxItemCategory,
} from "@/lib/taxation";

interface TaxBreakdownReportProps {
  title: string;
  teamBreakdown?: EmployerCostBreakdown;
  singleEmployeeBreakdown: EmployerCostBreakdown;
  scenarioBreakdowns?: {
    weeklyHours: number;
    breakdown?: EmployerCostBreakdown;
    overtime?: OvertimeAlternative;
  }[];
  defaultScope?: "team" | "single" | "44" | "42" | "40";
  compact?: boolean;
}

const categoryLabels: Record<TaxItemCategory, { label: string; badge: string }> = {
  guia_mensal: { label: "Guia mensal", badge: "badge--info" },
  provisao: { label: "Provisão", badge: "badge--warning" },
  beneficio: { label: "Benefício", badge: "badge--success" },
};

export default function TaxBreakdownReport({
  title,
  teamBreakdown,
  singleEmployeeBreakdown,
  scenarioBreakdowns = [],
  defaultScope,
  compact = false,
}: TaxBreakdownReportProps) {
  const initialScope =
    defaultScope ?? (teamBreakdown ? "team" : "single");
  const [scope, setScope] = useState<string>(initialScope);

  const selectedScenario = scenarioBreakdowns.find(
    (s) => String(s.weeklyHours) === scope && s.breakdown,
  );

  const activeBreakdown: EmployerCostBreakdown =
    selectedScenario?.breakdown ??
    (scope === "team" && teamBreakdown ? teamBreakdown : singleEmployeeBreakdown);

  const activeOvertime = selectedScenario?.overtime;

  const activeTitle = selectedScenario
    ? `${title} — Déficit cenário ${selectedScenario.weeklyHours}h/sem`
    : scope === "team" && teamBreakdown
      ? `${title} — Equipe atual (${teamBreakdown.headcount} pessoa${teamBreakdown.headcount === 1 ? "" : "s"})`
      : `${title} — Por 1 funcionário`;

  function handleExportCsv() {
    const csv = exportTaxReportToCsv(activeTitle, activeBreakdown);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `relatorio-tributario-${activeBreakdown.regime}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handlePrint() {
    if (typeof window !== "undefined") {
      window.print();
    }
  }

  const maxMonthly = Math.max(
    1,
    activeBreakdown.grossSalaryBase,
    ...activeBreakdown.items.map((item) => item.monthlyAmount),
  );

  const visibleItems = activeBreakdown.items.filter(
    (item) => item.monthlyAmount > 0 || item.category === "guia_mensal",
  );

  return (
    <section className={`panel stack-md tax-report ${compact ? "panel--compact" : ""}`} aria-label="Relatório tributário e de encargos">
      <div className="panel__header" style={{ marginBottom: 0 }}>
        <div>
          <p className="eyebrow">Mini-relatório tributário e trabalhista (2026)</p>
          <h2>{activeBreakdown.regimeShortName} — detalhamento por fator</h2>
          <p className="panel__subtitle">
            {activeBreakdown.regimeName} · Base legal principal: <strong>{activeBreakdown.legalBasis}</strong>
          </p>
        </div>
        <div className="action-row tax-report__actions">
          <button
            type="button"
            className="button button--small button--outline"
            onClick={handleExportCsv}
          >
            <Icon name="download" size={15} /> Exportar CSV
          </button>
          <button
            type="button"
            className="button button--small button--ghost"
            onClick={handlePrint}
          >
            <Icon name="layers" size={15} /> Imprimir / PDF
          </button>
        </div>
      </div>

      {teamBreakdown || scenarioBreakdowns.some((s) => s.breakdown) ? (
        <div className="chip-group tax-report__scope" role="group" aria-label="Escopo do relatório tributário">
          {teamBreakdown ? (
            <button
              type="button"
              className={`chip ${scope === "team" ? "chip--active" : ""}`}
              onClick={() => setScope("team")}
            >
              Equipe atual ({teamBreakdown.headcount})
            </button>
          ) : null}
          <button
            type="button"
            className={`chip ${scope === "single" ? "chip--active" : ""}`}
            onClick={() => setScope("single")}
          >
            1 funcionário
          </button>
          {scenarioBreakdowns
            .filter((s) => s.breakdown)
            .map((s) => (
              <button
                key={s.weeklyHours}
                type="button"
                className={`chip ${scope === String(s.weeklyHours) ? "chip--active" : ""}`}
                onClick={() => setScope(String(s.weeklyHours))}
              >
                Déficit {s.weeklyHours}h/sem
              </button>
            ))}
        </div>
      ) : null}

      <div className="kpi-grid">
        <div className="kpi-card">
          <span>Salário bruto base</span>
          <strong style={{ fontSize: "1.35rem" }}>{formatCurrency(activeBreakdown.grossSalaryBase)}</strong>
          <div className="field__hint">100,00% da base</div>
        </div>
        <div className="kpi-card">
          <span>Guias mensais (CPP/RAT/Sist. S/FGTS)</span>
          <strong style={{ fontSize: "1.35rem", color: "var(--accent-bright)" }}>
            {formatCurrency(activeBreakdown.directTaxesMonthly)}
          </strong>
          <div className="field__hint">
            {activeBreakdown.grossSalaryBase > 0
              ? `${((activeBreakdown.directTaxesMonthly / activeBreakdown.grossSalaryBase) * 100).toFixed(2).replace(".", ",")}% sobre o bruto`
              : "0,00%"}
          </div>
        </div>
        <div className="kpi-card">
          <span>Provisões + benefícios</span>
          <strong style={{ fontSize: "1.35rem", color: "var(--warning)" }}>
            {formatCurrency(activeBreakdown.provisionsMonthly + activeBreakdown.benefitsMonthly)}
          </strong>
          <div className="field__hint">
            {activeBreakdown.grossSalaryBase > 0
              ? `${(((activeBreakdown.provisionsMonthly + activeBreakdown.benefitsMonthly) / activeBreakdown.grossSalaryBase) * 100).toFixed(2).replace(".", ",")}% (13º, férias, multa, benef.)`
              : "0,00%"}
          </div>
        </div>
        <div className="kpi-card" style={{ borderColor: "var(--accent)" }}>
          <span>Custo total empresa / mês</span>
          <strong style={{ fontSize: "1.35rem", color: "var(--success)" }}>
            {formatCurrency(activeBreakdown.totalEmployerMonthly)}
          </strong>
          <div className="field__hint">
            {activeBreakdown.costMultiplier.toFixed(2).replace(".", ",")}× salário · {formatCurrency(activeBreakdown.totalEmployerAnnual)}/ano
          </div>
        </div>
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Fator / Encargo</th>
              <th>Categoria</th>
              <th>Alíquota</th>
              <th>Mensal (R$)</th>
              <th>Anual (R$)</th>
              <th>Peso</th>
              <th>Base Legal</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>Salário bruto base</strong></td>
              <td><span className="badge badge--info">Base</span></td>
              <td>100,00%</td>
              <td><strong>{formatCurrency(activeBreakdown.grossSalaryBase)}</strong></td>
              <td>{formatCurrency(activeBreakdown.grossSalaryBase * 12)}</td>
              <td style={{ minWidth: 92 }}>
                <div className="progress-bar">
                  <span className="progress-bar__fill" style={{ width: "100%" }} />
                </div>
              </td>
              <td className="field__hint">CLT / Contrato</td>
            </tr>
            {visibleItems.map((item) => {
              const cat = categoryLabels[item.category];
              const barWidth = Math.min(100, (item.monthlyAmount / maxMonthly) * 100);
              return (
                <tr key={item.key}>
                  <td><strong>{item.label}</strong></td>
                  <td>
                    <span className={`badge ${cat.badge}`}>{cat.label}</span>
                  </td>
                  <td style={{ whiteSpace: "nowrap" }}>
                    {item.ratePercent.toFixed(2).replace(".", ",")}%
                  </td>
                  <td style={{ whiteSpace: "nowrap" }}>
                    <strong>{formatCurrency(item.monthlyAmount)}</strong>
                  </td>
                  <td style={{ whiteSpace: "nowrap" }}>
                    {formatCurrency(item.annualAmount)}
                  </td>
                  <td style={{ minWidth: 92 }}>
                    <div className="progress-bar">
                      <span
                        className={`progress-bar__fill ${item.category === "provisao" ? "progress-bar__fill--warning" : item.category === "beneficio" ? "progress-bar__fill--success" : ""}`}
                        style={{ width: `${item.monthlyAmount > 0 ? Math.max(4, barWidth) : 0}%` }}
                      />
                    </div>
                  </td>
                  <td className="field__hint" style={{ minWidth: 165 }}>{item.legalBasis}</td>
                </tr>
              );
            })}
            <tr style={{ background: "rgba(88, 173, 255, 0.08)" }}>
              <td><strong>CUSTO TOTAL EMPRESA</strong></td>
              <td><span className="badge badge--success">Consolidado</span></td>
              <td><strong>{activeBreakdown.costMultiplier.toFixed(2).replace(".", ",")}×</strong></td>
              <td><strong>{formatCurrency(activeBreakdown.totalEmployerMonthly)}</strong></td>
              <td><strong>{formatCurrency(activeBreakdown.totalEmployerAnnual)}</strong></td>
              <td></td>
              <td className="field__hint">
                Total encargos: +{activeBreakdown.totalChargesPercent.toFixed(2).replace(".", ",")}%
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {activeOvertime ? (
        <div className="panel panel--compact stack-sm" style={{ background: "rgba(6, 24, 44, 0.72)" }}>
          <div className="panel__header" style={{ marginBottom: 4 }}>
            <div>
              <p className="eyebrow">Comparativo de decisão</p>
              <h3>Hora Extra 50% (+ DSR + encargos) vs Contratação proporcional</h3>
            </div>
            <span className={`badge ${activeOvertime.cheaperOption === "contratar" ? "badge--success" : "badge--warning"}`}>
              {activeOvertime.cheaperOption === "contratar"
                ? `Contratar economiza ${formatCurrency(Math.abs(activeOvertime.monthlyDifference))}/mês`
                : activeOvertime.cheaperOption === "hora_extra"
                  ? `HE economiza ${formatCurrency(Math.abs(activeOvertime.monthlyDifference))}/mês`
                  : "Custos equivalentes"}
            </span>
          </div>
          <div className="grid-3">
            <div className="hero-card__metric-box">
              <strong style={{ fontSize: "1.15rem" }}>{formatCurrency(activeOvertime.overtimeBaseMonthly)}</strong>
              <small>
                HE 50% ({activeOvertime.uncoveredMonthlyHours.toFixed(1).replace(".", ",")}h/mês × {formatCurrency(activeOvertime.overtimeHourlyRate)})
              </small>
            </div>
            <div className="hero-card__metric-box">
              <strong style={{ fontSize: "1.15rem" }}>
                {formatCurrency(activeOvertime.dsrMonthly + activeOvertime.employerChargesOnOvertime)}
              </strong>
              <small>
                DSR ({formatCurrency(activeOvertime.dsrMonthly)}) + encargos ({formatCurrency(activeOvertime.employerChargesOnOvertime)})
              </small>
            </div>
            <div className="hero-card__metric-box">
              <strong style={{ fontSize: "1.15rem", color: "var(--warning)" }}>
                {formatCurrency(activeOvertime.totalMonthly)}/mês
              </strong>
              <small>
                vs Contratação: {formatCurrency(activeOvertime.hiringMonthly)}/mês
              </small>
            </div>
          </div>
        </div>
      ) : null}

      <div className="panel panel--compact stack-sm" style={{ background: "rgba(6, 24, 44, 0.62)" }}>
        <div className="panel__header" style={{ marginBottom: 4 }}>
          <div>
            <p className="eyebrow">Informativo — Folha do empregado (2026)</p>
            <h3>Descontos legais estimados (por 1 colaborador)</h3>
          </div>
          <span className="badge badge--info">
            Líquido est.: {formatCurrency(activeBreakdown.employeePayroll.estimatedNetSalary)}
          </span>
        </div>
        <div className="grid-4">
          <div className="hero-card__metric-box">
            <strong style={{ fontSize: "1.1rem" }}>{formatCurrency(activeBreakdown.employeePayroll.grossSalary)}</strong>
            <small>Salário bruto</small>
          </div>
          <div className="hero-card__metric-box">
            <strong style={{ fontSize: "1.1rem" }}>-{formatCurrency(activeBreakdown.employeePayroll.inssEmployee)}</strong>
            <small>INSS ({activeBreakdown.employeePayroll.inssEffectiveRate.toFixed(2).replace(".", ",")}% ef.)</small>
          </div>
          <div className="hero-card__metric-box">
            <strong style={{ fontSize: "1.1rem" }}>-{formatCurrency(activeBreakdown.employeePayroll.irrfEmployee)}</strong>
            <small>IRRF 2026 (Lei 15.270/25)</small>
          </div>
          <div className="hero-card__metric-box">
            <strong style={{ fontSize: "1.1rem", color: "var(--success)" }}>
              {formatCurrency(activeBreakdown.employeePayroll.estimatedNetSalary)}
            </strong>
            <small>
              {activeBreakdown.employeePayroll.vtEmployeeDiscount > 0
                ? `Após VT (-${formatCurrency(activeBreakdown.employeePayroll.vtEmployeeDiscount)})`
                : "Salário líquido estimado"}
            </small>
          </div>
        </div>
        {activeBreakdown.employeePayroll.irrfExemptReason ? (
          <p className="field__hint">{activeBreakdown.employeePayroll.irrfExemptReason}</p>
        ) : null}
      </div>

      <div className="stack-sm">
        {activeBreakdown.legalAlerts.map((alert) => (
          <div key={alert.title} className={`alert alert--${alert.severity}`}>
            <Icon name={alert.severity === "info" ? "shield" : "alert"} size={17} />
            <div>
              <strong>{alert.title}:</strong> {alert.message}{" "}
              <span className="field__hint" style={{ display: "inline" }}>({alert.legalBasis})</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
