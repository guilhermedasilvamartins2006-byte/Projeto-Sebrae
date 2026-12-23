"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import NumberField from "@/components/simulator/NumberField";
import ScenarioCard from "@/components/simulator/ScenarioCard";
import TaxBreakdownReport from "@/components/TaxBreakdownReport";
import Icon from "@/components/ui/Icon";
import type { SimulationRecord, TemplateRecord } from "@/lib/repositories";
import {
  calculateSimulation,
  DEFAULT_SIMULATION_INPUTS,
  formatCurrency,
  formatHours,
  SIMULATION_FIELD_RULES,
  validateSimulationField,
  validateSimulationInputs,
  type SimulationField,
  type SimulationInputs,
} from "@/lib/simulator";
import {
  calculateEmployerCostBreakdown,
  DEFAULT_TAX_SETTINGS,
  TAX_REGIMES,
  type TaxRegimeId,
  type TaxSettings,
} from "@/lib/taxation";
import { SEGMENT_OPTIONS } from "@/lib/validation";

interface SimulatorWorkspaceProps {
  initialUser: { id: string; name: string } | null;
  initialSimulation: SimulationRecord | null;
  initialTemplate: TemplateRecord | null;
  initialRegime?: TaxRegimeId;
  initialSaved: SimulationRecord[];
}

const fieldOrder: SimulationField[] = [
  "openingDays",
  "openingHoursPerDay",
  "requiredPeopleAtOnce",
  "currentEmployees",
  "averageMonthlySalary",
];

const fieldMeta: Record<
  SimulationField,
  { id: string; label: string; prefix?: string; suffix?: string; description: string }
> = {
  openingDays: {
    id: "sim-opening-days",
    label: "Dias aberto por semana",
    suffix: "dias",
    description: "De 1 a 7 dias de funcionamento.",
  },
  openingHoursPerDay: {
    id: "sim-opening-hours",
    label: "Horas aberto por dia",
    suffix: "h/dia",
    description: "Aceita incrementos de 0,5 hora.",
  },
  requiredPeopleAtOnce: {
    id: "sim-required-people",
    label: "Pessoas necessárias ao mesmo tempo",
    suffix: "pessoas",
    description: "Quantidade mínima por turno ativo.",
  },
  currentEmployees: {
    id: "sim-current-employees",
    label: "Pessoas na equipe atual",
    suffix: "pessoas",
    description: "Total de colaboradores considerados.",
  },
  averageMonthlySalary: {
    id: "sim-average-salary",
    label: "Salário bruto mensal médio",
    prefix: "R$",
    description: "Salário mínimo nacional 2026: R$ 1.621,00.",
  },
};

export default function SimulatorWorkspace({
  initialUser,
  initialSimulation,
  initialTemplate,
  initialRegime,
  initialSaved,
}: SimulatorWorkspaceProps) {
  const defaultTax: TaxSettings = initialSimulation?.inputs.taxSettings
    ? initialSimulation.inputs.taxSettings
    : {
        ...DEFAULT_TAX_SETTINGS,
        regime: initialRegime ?? DEFAULT_TAX_SETTINGS.regime,
      };

  const startInputs: SimulationInputs = initialSimulation
    ? {
        ...initialSimulation.inputs,
        taxSettings: defaultTax,
      }
    : initialTemplate
      ? {
          openingDays: initialTemplate.openingDays,
          openingHoursPerDay: initialTemplate.openingHoursPerDay,
          requiredPeopleAtOnce: initialTemplate.requiredPeopleAtOnce,
          currentEmployees: initialTemplate.currentEmployees,
          averageMonthlySalary: initialTemplate.averageMonthlySalary,
          taxSettings: defaultTax,
        }
      : {
          ...DEFAULT_SIMULATION_INPUTS,
          taxSettings: defaultTax,
        };

  const [simId, setSimId] = useState<string | null>(initialSimulation?.id ?? null);
  const [name, setName] = useState<string>(
    initialSimulation?.name ?? initialTemplate?.name ?? "Meu cenário 5x2",
  );
  const [segment, setSegment] = useState<string>(
    initialSimulation?.segment ?? initialTemplate?.segment ?? "lojas-e-mercados",
  );
  const [notes, setNotes] = useState<string>(initialSimulation?.notes ?? "");
  const [inputs, setInputs] = useState<SimulationInputs>(startInputs);
  const [taxSettings, setTaxSettings] = useState<TaxSettings>(defaultTax);
  const [savedList, setSavedList] = useState<SimulationRecord[]>(initialSaved);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error" | "info"; text: string } | null>(null);

  useEffect(() => {
    if (initialTemplate) {
      setFeedback({
        type: "info",
        text: `Modelo "${initialTemplate.name}" carregado no simulador.`,
      });
    }
  }, [initialTemplate]);

  const effectiveInputs = useMemo<SimulationInputs>(
    () => ({ ...inputs, taxSettings }),
    [inputs, taxSettings],
  );

  const errors = useMemo(() => validateSimulationInputs(effectiveInputs), [effectiveInputs]);
  const result = useMemo(() => calculateSimulation(effectiveInputs), [effectiveInputs]);
  const singleEmployeeBreakdown = useMemo(
    () =>
      calculateEmployerCostBreakdown(
        Number.isFinite(inputs.averageMonthlySalary) ? inputs.averageMonthlySalary : 0,
        taxSettings,
        1,
      ),
    [inputs.averageMonthlySalary, taxSettings],
  );

  const activeRegimeMeta =
    TAX_REGIMES.find((r) => r.id === taxSettings.regime) ?? TAX_REGIMES[0];

  function updateField(field: SimulationField, value: number) {
    setInputs((current) => ({ ...current, [field]: value }));
  }

  function restoreDefaults() {
    setSimId(null);
    setName("Meu cenário 5x2");
    setSegment("lojas-e-mercados");
    setNotes("");
    setTaxSettings({ ...DEFAULT_TAX_SETTINGS });
    setInputs({ ...DEFAULT_SIMULATION_INPUTS, taxSettings: { ...DEFAULT_TAX_SETTINGS } });
    setFeedback({ type: "info", text: "Valores de exemplo restaurados." });
  }

  async function saveSimulation(saveAsNew = false) {
    if (!initialUser) {
      setFeedback({
        type: "error",
        text: "Faça login ou crie uma conta para salvar suas simulações no banco local.",
      });
      return;
    }
    if (!result) {
      setFeedback({ type: "error", text: "Corrija os campos inválidos antes de salvar." });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      const usePatch = Boolean(simId) && !saveAsNew;
      const endpoint = usePatch ? `/api/simulations/${simId}` : "/api/simulations";
      const method = usePatch ? "PATCH" : "POST";

      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: saveAsNew ? `${name} (cópia)` : name,
          segment,
          notes,
          inputs: effectiveInputs,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error ?? "Não foi possível salvar a simulação.");
      }
      const saved = data.simulation as SimulationRecord;
      setSimId(saved.id);
      setName(saved.name);
      setSavedList((prev) => {
        const filtered = prev.filter((item) => item.id !== saved.id);
        return [saved, ...filtered];
      });
      setFeedback({
        type: "success",
        text: usePatch ? "Simulação atualizada com sucesso." : "Simulação salva no seu painel.",
      });
    } catch (error) {
      setFeedback({
        type: "error",
        text: error instanceof Error ? error.message : "Erro ao salvar simulação.",
      });
    } finally {
      setSaving(false);
    }
  }

  function loadSaved(sim: SimulationRecord) {
    setSimId(sim.id);
    setName(sim.name);
    setSegment(sim.segment);
    setNotes(sim.notes);
    setInputs(sim.inputs);
    setTaxSettings(sim.inputs.taxSettings ?? { ...DEFAULT_TAX_SETTINGS });
    setFeedback({ type: "info", text: `Simulação "${sim.name}" carregada para edição.` });
  }

  async function removeSaved(id: string) {
    const response = await fetch(`/api/simulations/${id}`, { method: "DELETE" });
    if (response.ok) {
      setSavedList((prev) => prev.filter((item) => item.id !== id));
      if (simId === id) setSimId(null);
      setFeedback({ type: "success", text: "Simulação excluída." });
    }
  }

  function exportCsv() {
    if (!result) return;
    const header =
      "Cenario,Regime,Horas Semanais,Divisor,Necessidade (h),Capacidade (h),Deficit (h),Folga (h),Equivalentes,Salario Proporcional,Total com Encargos,Hora Extra 50% + DSR + Encargos";
    const rows = result.scenarios.map((s) =>
      [
        `"${name.replaceAll('"', '""')}"`,
        `"${activeRegimeMeta.shortName}"`,
        s.weeklyHours,
        s.divisor,
        s.requiredWeeklyHours,
        s.availableWeeklyHours,
        s.uncoveredHours,
        s.spareHours,
        s.fullTimeEquivalent.toFixed(2),
        s.grossSalaryEquivalent.toFixed(2),
        s.estimatedWithCharges.toFixed(2),
        (s.overtimeAlternative?.totalMonthly ?? 0).toFixed(2),
      ].join(","),
    );
    const blob = new Blob([[header, ...rows].join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "simulacao-ste-5x2.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  const scheduleQuery = new URLSearchParams({
    name: `Escala — ${name}`,
    segment,
    openingDays: String(inputs.openingDays),
    openingHoursPerDay: String(inputs.openingHoursPerDay),
    requiredPeoplePerDay: String(inputs.requiredPeopleAtOnce),
    employees: String(inputs.currentEmployees),
    weeklyHourLimit: "42",
  }).toString();

  return (
    <div className="stack-lg">
      {feedback ? (
        <div className={`alert alert--${feedback.type}`} role="status">
          <Icon name={feedback.type === "error" ? "alert" : "check"} size={18} />
          <span>{feedback.text}</span>
        </div>
      ) : null}

      <div className="simulator-layout">
        <section className="panel stack-md no-print" aria-label="Parâmetros da simulação">
          <div className="panel__header" style={{ marginBottom: 0 }}>
            <div>
              <h2>Parâmetros da operação</h2>
              <p className="panel__subtitle">Ajuste os números e o regime tributário.</p>
            </div>
            <button type="button" className="button button--small button--ghost" onClick={restoreDefaults}>
              <Icon name="refresh" size={15} /> Restaurar
            </button>
          </div>

          <div className="field">
            <label htmlFor="sim-name">Nome do cenário</label>
            <input
              id="sim-name"
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex.: Loja Centro — Transição 42h"
            />
          </div>

          <div className="field">
            <label htmlFor="sim-segment">Segmento</label>
            <select
              id="sim-segment"
              className="select"
              value={segment}
              onChange={(e) => setSegment(e.target.value)}
            >
              {SEGMENT_OPTIONS.map((item) => (
                <option key={item.slug} value={item.slug}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <div className="simulator-fields">
            {fieldOrder.map((field) => {
              const meta = fieldMeta[field];
              const rule = SIMULATION_FIELD_RULES[field];
              const value = inputs[field];
              return (
                <NumberField
                  key={field}
                  id={meta.id}
                  label={meta.label}
                  min={rule.min}
                  max={rule.max}
                  step={rule.step}
                  value={value}
                  prefix={meta.prefix}
                  suffix={meta.suffix}
                  description={meta.description}
                  error={validateSimulationField(field, value)}
                  onValueChange={(nextValue) => updateField(field, nextValue)}
                />
              );
            })}
          </div>

          <div className="panel panel--compact stack-sm" style={{ background: "rgba(6, 24, 44, 0.72)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
              <strong style={{ fontSize: "0.9rem" }}>Regime tributário (2026)</strong>
              <Link href="/tributacao" className="text-link" style={{ fontSize: "0.78rem" }}>
                Comparar regimes
              </Link>
            </div>
            <div className="field">
              <label htmlFor="sim-regime">Enquadramento</label>
              <select
                id="sim-regime"
                className="select"
                value={taxSettings.regime}
                onChange={(e) =>
                  setTaxSettings((prev) => ({
                    ...prev,
                    regime: e.target.value as TaxRegimeId,
                  }))
                }
              >
                {TAX_REGIMES.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.shortName}
                  </option>
                ))}
              </select>
              <p className="field__hint">{activeRegimeMeta.legalBasis}</p>
            </div>

            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={taxSettings.includeProvisions}
                onChange={(e) =>
                  setTaxSettings((prev) => ({ ...prev, includeProvisions: e.target.checked }))
                }
              />
              Incluir provisões (13º, férias+1/3 e reflexos)
            </label>

            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={taxSettings.includeFgtsFineProvision}
                onChange={(e) =>
                  setTaxSettings((prev) => ({ ...prev, includeFgtsFineProvision: e.target.checked }))
                }
              />
              Provisão multa rescisória FGTS (40%)
            </label>

            <details>
              <summary style={{ cursor: "pointer", fontSize: "0.82rem", color: "var(--accent-bright)", fontWeight: 700, paddingTop: 4 }}>
                Ajustes avançados (RAT, FAP, Terceiros, VT/VR)
              </summary>
              <div className="stack-sm" style={{ marginTop: 10 }}>
                {activeRegimeMeta.allowsCustomRat ? (
                  <div className="form-grid">
                    <div className="field">
                      <label htmlFor="sim-rat">RAT (%)</label>
                      <select
                        id="sim-rat"
                        className="select"
                        value={taxSettings.ratRate}
                        onChange={(e) =>
                          setTaxSettings((prev) => ({ ...prev, ratRate: Number(e.target.value) }))
                        }
                      >
                        <option value={1}>1% (leve)</option>
                        <option value={2}>2% (médio)</option>
                        <option value={3}>3% (grave)</option>
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="sim-fap">FAP (0,5–2,0)</label>
                      <input
                        id="sim-fap"
                        type="number"
                        min={0.5}
                        max={2}
                        step={0.05}
                        className="input"
                        value={taxSettings.fap}
                        onChange={(e) =>
                          setTaxSettings((prev) => ({ ...prev, fap: Number(e.target.value) || 1 }))
                        }
                      />
                    </div>
                  </div>
                ) : null}

                {activeRegimeMeta.allowsCustomTerceiros ? (
                  <div className="field">
                    <label htmlFor="sim-terceiros">Terceiros / Sistema S (%)</label>
                    <input
                      id="sim-terceiros"
                      type="number"
                      min={0}
                      max={10}
                      step={0.1}
                      className="input"
                      value={taxSettings.terceirosRate}
                      onChange={(e) =>
                        setTaxSettings((prev) => ({
                          ...prev,
                          terceirosRate: Math.max(0, Math.min(10, Number(e.target.value) || 0)),
                        }))
                      }
                    />
                  </div>
                ) : null}

                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="sim-vt">VT total / pessoa (R$)</label>
                    <input
                      id="sim-vt"
                      type="number"
                      min={0}
                      max={5000}
                      step={10}
                      className="input"
                      value={taxSettings.vtMonthlyTotal}
                      onChange={(e) =>
                        setTaxSettings((prev) => ({
                          ...prev,
                          vtMonthlyTotal: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                    />
                    <span className="field__hint">Desconta até 6% do salário bruto.</span>
                  </div>
                  <div className="field">
                    <label htmlFor="sim-vr">VA/VR empresa (R$)</label>
                    <input
                      id="sim-vr"
                      type="number"
                      min={0}
                      max={5000}
                      step={10}
                      className="input"
                      value={taxSettings.vrMonthlyCompany}
                      onChange={(e) =>
                        setTaxSettings((prev) => ({
                          ...prev,
                          vrMonthlyCompany: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                    />
                    <span className="field__hint">Opcional / PAT.</span>
                  </div>
                </div>
              </div>
            </details>
          </div>

          <div className="field">
            <label htmlFor="sim-notes">Observações (opcional)</label>
            <textarea
              id="sim-notes"
              className="textarea"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Anote premissas para revisar com RH ou contabilidade..."
            />
          </div>

          <div className="stack-sm">
            <button
              type="button"
              className="button button--primary button--full"
              onClick={() => saveSimulation(false)}
              disabled={saving || !result}
            >
              <Icon name="save" size={17} />
              {saving ? "Salvando..." : simId ? "Atualizar simulação" : "Salvar simulação"}
            </button>
            {simId && initialUser ? (
              <button
                type="button"
                className="button button--outline button--full"
                onClick={() => saveSimulation(true)}
                disabled={saving || !result}
              >
                <Icon name="copy" size={16} /> Salvar como nova cópia
              </button>
            ) : null}
            {!initialUser ? (
              <p className="field__hint">
                Quer persistir no banco? <Link href="/login?next=/simulador" className="text-link">Entre na sua conta</Link>.
              </p>
            ) : null}
          </div>
        </section>

        <section className="stack-md" aria-live="polite">
          {result ? (
            <>
              <div className="panel">
                <div className="panel__header">
                  <div>
                    <p className="eyebrow">Resumo da necessidade · {activeRegimeMeta.shortName}</p>
                    <h2>
                      {formatHours(result.requiredWeeklyHours)} horas semanais de cobertura
                    </h2>
                  </div>
                  <div className="action-row no-print">
                    <button type="button" className="button button--small button--outline" onClick={exportCsv}>
                      <Icon name="download" size={15} /> Exportar CSV
                    </button>
                    <Link href={`/escalas?${scheduleQuery}`} className="button button--small button--primary">
                      Enviar para Escalas <Icon name="arrow-right" size={15} />
                    </Link>
                  </div>
                </div>

                <div className="bars-chart">
                  {result.scenarios.map((scenario) => {
                    const max = Math.max(
                      result.requiredWeeklyHours,
                      ...result.scenarios.map((s) => s.availableWeeklyHours),
                    );
                    const width = max > 0 ? Math.min(100, (scenario.availableWeeklyHours / max) * 100) : 0;
                    const hasGap = scenario.uncoveredHours > 0;
                    return (
                      <div className="bars-chart__row" key={scenario.weeklyHours}>
                        <strong>{scenario.weeklyHours}h / sem</strong>
                        <div className="bars-chart__track">
                          <span
                            className={`progress-bar__fill ${hasGap ? "progress-bar__fill--warning" : "progress-bar__fill--success"}`}
                            style={{ width: `${width}%` }}
                          />
                        </div>
                        <span style={{ textAlign: "right", color: "var(--muted)" }}>
                          {formatHours(scenario.availableWeeklyHours)}h cap.
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="scenario-grid">
                {result.scenarios.map((scenario) => (
                  <ScenarioCard
                    key={scenario.weeklyHours}
                    result={scenario}
                    isHighlighted={scenario.weeklyHours === 42}
                  />
                ))}
              </div>

              <TaxBreakdownReport
                title={name}
                teamBreakdown={result.currentTeamCost}
                singleEmployeeBreakdown={singleEmployeeBreakdown}
                scenarioBreakdowns={result.scenarios.map((s) => ({
                  weeklyHours: s.weeklyHours,
                  breakdown: s.taxBreakdown,
                  overtime: s.overtimeAlternative,
                }))}
              />

              <div className="panel">
                <div className="panel__header">
                  <h3>Tabela comparativa de cobertura e custo</h3>
                </div>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Jornada</th>
                        <th>Divisor</th>
                        <th>Capacidade</th>
                        <th>Déficit / Folga</th>
                        <th>Pessoas eq.</th>
                        <th>Contratação c/ encargos</th>
                        <th>HE 50% + DSR c/ encargos</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.scenarios.map((s) => (
                        <tr key={s.weeklyHours}>
                          <td><strong>{s.weeklyHours}h/sem</strong></td>
                          <td>{s.divisor}</td>
                          <td>{formatHours(s.availableWeeklyHours)}h</td>
                          <td>
                            {s.uncoveredHours > 0
                              ? `-${formatHours(s.uncoveredHours)}h`
                              : `+${formatHours(s.spareHours)}h`}
                          </td>
                          <td>{formatHours(s.fullTimeEquivalent)}</td>
                          <td>
                            {s.uncoveredHours > 0
                              ? formatCurrency(s.estimatedWithCharges)
                              : "R$ 0,00"}
                          </td>
                          <td>
                            {s.overtimeAlternative
                              ? formatCurrency(s.overtimeAlternative.totalMonthly)
                              : "R$ 0,00"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : (
            <div className="alert alert--error" role="alert">
              <Icon name="alert" size={20} />
              <div>
                <strong>Revise os valores informados:</strong>
                <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>
                  {errors.map((err) => (
                    <li key={err}>{err}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {initialUser ? (
            <div className="panel no-print">
              <div className="panel__header">
                <h3>Simulações salvas ({savedList.length})</h3>
                <Link href="/painel/simulacoes" className="text-link">
                  Gerenciar no painel
                </Link>
              </div>
              {savedList.length === 0 ? (
                <p className="panel__subtitle">Você ainda não salvou cenários.</p>
              ) : (
                <div className="stack-sm">
                  {savedList.slice(0, 5).map((item) => (
                    <div
                      key={item.id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 12,
                        padding: 12,
                        border: "1px solid var(--line)",
                        borderRadius: "var(--radius-xs)",
                        background: "rgba(6, 24, 44, 0.65)",
                        flexWrap: "wrap",
                      }}
                    >
                      <div>
                        <strong>{item.name}</strong>
                        <p className="field__hint">
                          {item.inputs.openingDays}d × {item.inputs.openingHoursPerDay}h · {item.inputs.currentEmployees} pessoas
                        </p>
                      </div>
                      <div className="action-row">
                        <button type="button" className="button button--small button--outline" onClick={() => loadSaved(item)}>
                          Carregar
                        </button>
                        <button type="button" className="button button--small button--danger" onClick={() => removeSaved(item.id)}>
                          <Icon name="trash" size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}
