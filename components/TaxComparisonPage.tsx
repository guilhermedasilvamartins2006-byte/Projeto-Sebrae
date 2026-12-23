"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import TaxBreakdownReport from "@/components/TaxBreakdownReport";
import Icon from "@/components/ui/Icon";
import { formatCurrency } from "@/lib/simulator";
import {
  calculateEmployerCostBreakdown,
  DEFAULT_TAX_SETTINGS,
  INSS_BRACKETS_2026,
  IRRF_BRACKETS_2026,
  MINIMUM_WAGE_2026,
  TAX_REGIMES,
  type TaxRegimeId,
} from "@/lib/taxation";

export default function TaxComparisonPage() {
  const [salary, setSalary] = useState(MINIMUM_WAGE_2026);
  const [headcount, setHeadcount] = useState(3);
  const [selectedRegime, setSelectedRegime] = useState<TaxRegimeId>("simples_anexo_1_3_5");
  const [includeProvisions, setIncludeProvisions] = useState(true);
  const [includeFgtsFine, setIncludeFgtsFine] = useState(true);
  const [vtMonthlyTotal, setVtMonthlyTotal] = useState(0);
  const [vrMonthlyCompany, setVrMonthlyCompany] = useState(0);

  const comparisons = useMemo(
    () =>
      TAX_REGIMES.map((meta) => {
        const settings = {
          ...DEFAULT_TAX_SETTINGS,
          regime: meta.id,
          includeProvisions,
          includeFgtsFineProvision: includeFgtsFine,
          vtMonthlyTotal,
          vrMonthlyCompany,
        };
        return {
          meta,
          breakdown: calculateEmployerCostBreakdown(salary * headcount, settings, headcount),
          single: calculateEmployerCostBreakdown(salary, settings, 1),
        };
      }),
    [salary, headcount, includeProvisions, includeFgtsFine, vtMonthlyTotal, vrMonthlyCompany],
  );

  const selected =
    comparisons.find((c) => c.meta.id === selectedRegime) ?? comparisons[0];
  const minMonthly = Math.min(...comparisons.map((c) => c.breakdown.totalEmployerMonthly));

  return (
    <div className="stack-lg">
      <section className="panel stack-md no-print">
        <div className="panel__header" style={{ marginBottom: 0 }}>
          <div>
            <h2>Parâmetros da comparação</h2>
            <p className="panel__subtitle">
              Compare os 4 enquadramentos lado a lado e clique em um card para abrir o mini-relatório detalhado.
            </p>
          </div>
          <Link
            href={`/simulador?regime=${selectedRegime}`}
            className="button button--primary button--small"
          >
            Simular 5x2 neste regime <Icon name="arrow-right" size={15} />
          </Link>
        </div>

        <div className="form-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
          <div className="field">
            <label htmlFor="tax-salary">Salário bruto / pessoa (R$)</label>
            <input
              id="tax-salary"
              type="number"
              min={1}
              step={10}
              className="input"
              value={salary}
              onChange={(e) => setSalary(Math.max(1, Number(e.target.value) || 0))}
            />
            <span className="field__hint">Mínimo 2026: {formatCurrency(MINIMUM_WAGE_2026)}</span>
          </div>
          <div className="field">
            <label htmlFor="tax-headcount">Quantidade de funcionários</label>
            <input
              id="tax-headcount"
              type="number"
              min={1}
              max={100}
              className="input"
              value={headcount}
              onChange={(e) => setHeadcount(Math.max(1, Math.min(100, Number(e.target.value) || 1)))}
            />
          </div>
          <div className="field">
            <label htmlFor="tax-vt">VT total / pessoa (R$)</label>
            <input
              id="tax-vt"
              type="number"
              min={0}
              step={10}
              className="input"
              value={vtMonthlyTotal}
              onChange={(e) => setVtMonthlyTotal(Math.max(0, Number(e.target.value) || 0))}
            />
          </div>
          <div className="field">
            <label htmlFor="tax-vr">VA/VR empresa / pessoa (R$)</label>
            <input
              id="tax-vr"
              type="number"
              min={0}
              step={10}
              className="input"
              value={vrMonthlyCompany}
              onChange={(e) => setVrMonthlyCompany(Math.max(0, Number(e.target.value) || 0))}
            />
          </div>
        </div>

        <div className="action-row" style={{ gap: 20 }}>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={includeProvisions}
              onChange={(e) => setIncludeProvisions(e.target.checked)}
            />
            Incluir provisões (13º, férias + 1/3 e reflexos)
          </label>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={includeFgtsFine}
              onChange={(e) => setIncludeFgtsFine(e.target.checked)}
            />
            Incluir provisão multa rescisória FGTS (40%)
          </label>
        </div>
      </section>

      <div className="grid-4">
        {comparisons.map(({ meta, breakdown }) => {
          const isSelected = meta.id === selectedRegime;
          const diff = breakdown.totalEmployerMonthly - minMonthly;
          return (
            <button
              key={meta.id}
              type="button"
              onClick={() => setSelectedRegime(meta.id)}
              className={`scenario-card ${isSelected ? "scenario-card--highlighted" : ""}`}
              style={{ textAlign: "left", cursor: "pointer" }}
            >
              <div className="scenario-card__top">
                <span className="badge badge--info">{meta.shortName}</span>
                {diff < 1 ? (
                  <span className="badge badge--success">Menor folha</span>
                ) : (
                  <span className="badge badge--warning">+{formatCurrency(diff)}/mês</span>
                )}
              </div>
              <div>
                <h3 style={{ fontSize: "1.45rem" }}>
                  {formatCurrency(breakdown.totalEmployerMonthly)}
                  <small> /mês</small>
                </h3>
                <p className="field__hint" style={{ marginTop: 4 }}>
                  {breakdown.costMultiplier.toFixed(2).replace(".", ",")}× salário · {formatCurrency(breakdown.totalEmployerAnnual)}/ano
                </p>
              </div>
              <p style={{ margin: 0, color: "var(--muted)", fontSize: "0.82rem" }}>
                Encargos diretos: <strong>{formatCurrency(breakdown.directTaxesMonthly)}</strong>
                <br />
                Provisões + benef.: <strong>{formatCurrency(breakdown.provisionsMonthly + breakdown.benefitsMonthly)}</strong>
              </p>
              <span className="field__hint">{meta.legalBasis}</span>
            </button>
          );
        })}
      </div>

      <TaxBreakdownReport
        title={`Comparativo ${selected.meta.shortName}`}
        teamBreakdown={selected.breakdown}
        singleEmployeeBreakdown={selected.single}
        defaultScope="team"
      />

      <div className="grid-2">
        <section className="panel stack-sm">
          <div>
            <p className="eyebrow">Referência oficial 2026</p>
            <h3>Tabela progressiva INSS (Empregado)</h3>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Faixa salarial</th>
                  <th>Alíquota</th>
                </tr>
              </thead>
              <tbody>
                {INSS_BRACKETS_2026.map((b) => (
                  <tr key={b.label}>
                    <td>{b.label}</td>
                    <td><strong>{(b.rate * 100).toFixed(1).replace(".", ",")}%</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="field__hint">
            Teto INSS 2026: R$ 8.475,55 · Desconto máximo: R$ 988,09.
          </p>
        </section>

        <section className="panel stack-sm">
          <div>
            <p className="eyebrow">Lei nº 15.270/2025 (vigente em 2026)</p>
            <h3>Tabela IRRF e faixa de isenção</h3>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Base de cálculo</th>
                  <th>Alíquota</th>
                  <th>Parcela a deduzir</th>
                </tr>
              </thead>
              <tbody>
                {IRRF_BRACKETS_2026.map((b) => (
                  <tr key={b.label}>
                    <td>{b.label}</td>
                    <td><strong>{(b.rate * 100).toFixed(1).replace(".", ",")}%</strong></td>
                    <td>{b.deduction > 0 ? formatCurrency(b.deduction) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="field__hint">
            Isenção total até R$ 5.000,00. Redutor decrescente de R$ 5.000,01 a R$ 7.350,00 (978,62 − 0,133145 × bruto). Desconto simplificado mensal: R$ 607,20.
          </p>
        </section>
      </div>

      <section className="panel stack-sm">
        <div>
          <p className="eyebrow">Guia rápido CLT — Escala 5x2</p>
          <h3>Fatores jurídicos que impactam o custo da escala</h3>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Fator</th>
                <th>Regra / Percentual</th>
                <th>Base legal</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>Horas Extras (dias úteis)</strong></td>
                <td>Mínimo de +50% sobre a hora normal (salvo CCT superior).</td>
                <td>CF/88, art. 7º, XVI · CLT, art. 59</td>
              </tr>
              <tr>
                <td><strong>Domingos e Feriados sem folga</strong></td>
                <td>Pagamento em dobro (+100%) se não houver folga compensatória.</td>
                <td>Lei nº 605/1949 · Súmula 146 TST</td>
              </tr>
              <tr>
                <td><strong>DSR sobre Horas Extras</strong></td>
                <td>Reflexo das HE habituais no repouso semanal (~1/6 = 16,67%).</td>
                <td>Lei nº 605/1949 · Súmula 172 TST</td>
              </tr>
              <tr>
                <td><strong>Adicional Noturno (urbano)</strong></td>
                <td>+20% entre 22h e 5h + hora noturna reduzida (52m30s).</td>
                <td>CLT, art. 73</td>
              </tr>
              <tr>
                <td><strong>Intervalo Interjornada</strong></td>
                <td>Mínimo de 11h consecutivas entre uma jornada e outra.</td>
                <td>CLT, art. 66 · Súmula 110 TST</td>
              </tr>
              <tr>
                <td><strong>Revezamento dominical (comércio)</strong></td>
                <td>Folga dominical ao menos 1x a cada 3 semanas (feriados exigem CCT).</td>
                <td>Lei nº 10.101/2000, art. 6º</td>
              </tr>
              <tr>
                <td><strong>Vale-Transporte</strong></td>
                <td>Desconto máximo de 6% do salário bruto; excedente é custo empresa.</td>
                <td>Lei nº 7.418/1985</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
