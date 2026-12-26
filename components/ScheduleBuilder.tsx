"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import Icon from "@/components/ui/Icon";
import type { EmployeeRecord, ScheduleRecord, TeamRecord, TemplateRecord } from "@/lib/repositories";
import {
  analyzeSchedule,
  exportScheduleToCsv,
  generateSuggested5x2Schedule,
  isRestShift,
  SHIFT_PRESETS,
  WEEK_DAY_LABELS,
  WEEK_DAYS,
  type ScheduleRow,
  type WeekDay,
} from "@/lib/schedule";
import { SEGMENT_OPTIONS } from "@/lib/validation";

interface ScheduleBuilderProps {
  initialUser: { id: string; name: string } | null;
  initialSchedule: ScheduleRecord | null;
  initialTemplate: TemplateRecord | null;
  initialTeams: TeamRecord[];
  initialEmployees: EmployeeRecord[];
  initialQuery: {
    name?: string;
    segment?: string;
    openingDays?: number;
    openingHoursPerDay?: number;
    requiredPeoplePerDay?: number;
    employees?: number;
    weeklyHourLimit?: number;
  };
}

export default function ScheduleBuilder({
  initialUser,
  initialSchedule,
  initialTemplate,
  initialTeams,
  initialEmployees,
  initialQuery,
}: ScheduleBuilderProps) {
  const defaultOpeningDays =
    initialSchedule?.openingDays ?? initialTemplate?.openingDays ?? initialQuery.openingDays ?? 7;
  const defaultHoursPerDay =
    initialSchedule?.openingHoursPerDay ??
    initialTemplate?.openingHoursPerDay ??
    initialQuery.openingHoursPerDay ??
    12;
  const defaultRequired =
    initialSchedule?.requiredPeoplePerDay ??
    initialTemplate?.requiredPeopleAtOnce ??
    initialQuery.requiredPeoplePerDay ??
    2;
  const defaultLimit =
    initialSchedule?.weeklyHourLimit ??
    initialTemplate?.weeklyHourLimit ??
    initialQuery.weeklyHourLimit ??
    42;

  const initialRows: ScheduleRow[] = initialSchedule?.rows
    ? initialSchedule.rows
    : generateSuggested5x2Schedule({
        employees: Array.from(
          {
            length: Math.max(
              2,
              Math.min(12, initialTemplate?.currentEmployees ?? initialQuery.employees ?? 4),
            ),
          },
          (_, i) => ({
            id: `emp-${i + 1}`,
            name: `Colaborador ${i + 1}`,
            role: i === 0 ? "Líder de Turno" : "Atendimento",
            weeklyHourLimit: defaultLimit,
          }),
        ),
        openingDays: defaultOpeningDays,
        openingHoursPerDay: defaultHoursPerDay,
        requiredPeoplePerDay: defaultRequired,
        weeklyHourLimit: defaultLimit,
        primaryShift: initialTemplate?.recommendedShifts[0],
        secondaryShift: initialTemplate?.recommendedShifts[1],
      });

  const [scheduleId, setScheduleId] = useState<string | null>(initialSchedule?.id ?? null);
  const [name, setName] = useState(
    initialSchedule?.name ??
      initialQuery.name ??
      (initialTemplate ? `Escala — ${initialTemplate.name}` : "Escala semanal 5x2"),
  );
  const [segment, setSegment] = useState(
    initialSchedule?.segment ?? initialTemplate?.segment ?? initialQuery.segment ?? "lojas-e-mercados",
  );
  const [teamId, setTeamId] = useState<string>(initialSchedule?.teamId ?? "");
  const [openingDays, setOpeningDays] = useState(defaultOpeningDays);
  const [openingHoursPerDay, setOpeningHoursPerDay] = useState(defaultHoursPerDay);
  const [requiredPeoplePerDay, setRequiredPeoplePerDay] = useState(defaultRequired);
  const [weeklyHourLimit, setWeeklyHourLimit] = useState(defaultLimit);
  const [rows, setRows] = useState<ScheduleRow[]>(initialRows);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error" | "info"; text: string } | null>(null);

  const analysis = useMemo(
    () =>
      analyzeSchedule(rows, {
        openingDays,
        openingHoursPerDay,
        requiredPeoplePerDay,
        weeklyHourLimit,
      }),
    [rows, openingDays, openingHoursPerDay, requiredPeoplePerDay, weeklyHourLimit],
  );

  function updateRow(index: number, patch: Partial<ScheduleRow>) {
    setRows((prev) => prev.map((row, idx) => (idx === index ? { ...row, ...patch } : row)));
  }

  function updateShift(index: number, day: WeekDay, value: string) {
    setRows((prev) =>
      prev.map((row, idx) =>
        idx === index ? { ...row, shifts: { ...row.shifts, [day]: value } } : row,
      ),
    );
  }

  function addRow() {
    setRows((prev) => [
      ...prev,
      {
        id: `emp-${Date.now()}`,
        employeeName: `Colaborador ${prev.length + 1}`,
        role: "Atendimento",
        weeklyHourLimit,
        shifts: {
          seg: "08:00-16:00",
          ter: "08:00-16:00",
          qua: "08:00-16:00",
          qui: "08:00-16:00",
          sex: "08:00-16:00",
          sab: "Folga",
          dom: "Folga",
        },
      },
    ]);
  }

  function removeRow(index: number) {
    if (rows.length <= 1) return;
    setRows((prev) => prev.filter((_, idx) => idx !== index));
  }

  function loadTeamEmployees(selectedTeamId: string) {
    setTeamId(selectedTeamId);
    if (!selectedTeamId) return;
    const teamPeople = initialEmployees.filter((emp) => emp.teamId === selectedTeamId);
    if (teamPeople.length === 0) {
      setFeedback({ type: "info", text: "Essa equipe ainda não possui colaboradores cadastrados." });
      return;
    }
    const generated = generateSuggested5x2Schedule({
      employees: teamPeople.map((emp) => ({
        id: emp.id,
        name: emp.name,
        role: emp.role,
        weeklyHourLimit: emp.weeklyHourLimit,
      })),
      openingDays,
      openingHoursPerDay,
      requiredPeoplePerDay,
      weeklyHourLimit,
    });
    setRows(generated);
    setFeedback({ type: "info", text: `${teamPeople.length} colaborador(es) carregados da equipe.` });
  }

  async function generateSuggestion() {
    setBusy(true);
    setFeedback(null);
    try {
      const response = await fetch("/api/schedules/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employees: rows.map((row) => ({
            id: row.id,
            name: row.employeeName,
            role: row.role,
            weeklyHourLimit: row.weeklyHourLimit,
          })),
          openingDays,
          openingHoursPerDay,
          requiredPeoplePerDay,
          weeklyHourLimit,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Falha ao gerar sugestão.");
      setRows(data.rows as ScheduleRow[]);
      setFeedback({ type: "success", text: "Sugestão automática 5x2 aplicada à grade." });
    } catch (error) {
      setFeedback({
        type: "error",
        text: error instanceof Error ? error.message : "Erro ao gerar escala.",
      });
    } finally {
      setBusy(false);
    }
  }

  async function saveSchedule() {
    if (!initialUser) {
      setFeedback({ type: "error", text: "Faça login para salvar escalas no banco local." });
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      const url = scheduleId ? `/api/schedules/${scheduleId}` : "/api/schedules";
      const method = scheduleId ? "PATCH" : "POST";
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          teamId: teamId || null,
          segment,
          openingDays,
          openingHoursPerDay,
          requiredPeoplePerDay,
          weeklyHourLimit,
          rows,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Erro ao salvar escala.");
      const saved = data.schedule as ScheduleRecord;
      setScheduleId(saved.id);
      setFeedback({
        type: "success",
        text: scheduleId ? "Escala atualizada com sucesso." : "Escala salva no painel.",
      });
    } catch (error) {
      setFeedback({
        type: "error",
        text: error instanceof Error ? error.message : "Erro ao salvar escala.",
      });
    } finally {
      setBusy(false);
    }
  }

  function downloadLocalCsv() {
    const csv = exportScheduleToCsv(name, rows, analysis);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "escala-ste-5x2.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  function downloadLocalJson() {
    const payload = JSON.stringify(
      { name, segment, openingDays, openingHoursPerDay, requiredPeoplePerDay, weeklyHourLimit, rows, analysis },
      null,
      2,
    );
    const blob = new Blob([payload], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "escala-ste-5x2.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="stack-lg">
      {feedback ? (
        <div className={`alert alert--${feedback.type}`} role="status">
          <Icon name={feedback.type === "error" ? "alert" : "check"} size={18} />
          <span>{feedback.text}</span>
        </div>
      ) : null}

      <section className="panel stack-md">
        <div className="panel__header" style={{ marginBottom: 0 }}>
          <div>
            <h2>Configuração da escala</h2>
            <p className="panel__subtitle">Defina a meta de cobertura e gere uma distribuição 5x2 equilibrada.</p>
          </div>
          <div className="action-row">
            <button type="button" className="button button--small button--outline" onClick={generateSuggestion} disabled={busy}>
              <Icon name="sparkles" size={15} /> Gerar sugestão 5x2
            </button>
            <button type="button" className="button button--small button--primary" onClick={saveSchedule} disabled={busy}>
              <Icon name="save" size={15} /> {scheduleId ? "Atualizar escala" : "Salvar escala"}
            </button>
          </div>
        </div>

        <div className="form-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
          <div className="field">
            <label htmlFor="sched-name">Nome da escala</label>
            <input id="sched-name" className="input" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="sched-segment">Segmento</label>
            <select id="sched-segment" className="select" value={segment} onChange={(e) => setSegment(e.target.value)}>
              {SEGMENT_OPTIONS.map((item) => (
                <option key={item.slug} value={item.slug}>{item.label}</option>
              ))}
            </select>
          </div>
          {initialTeams.length > 0 ? (
            <div className="field">
              <label htmlFor="sched-team">Carregar equipe cadastrada</label>
              <select
                id="sched-team"
                className="select"
                value={teamId}
                onChange={(e) => loadTeamEmployees(e.target.value)}
              >
                <option value="">(Avulso / manual)</option>
                {initialTeams.map((team) => (
                  <option key={team.id} value={team.id}>
                    {team.name} ({team.employeeCount})
                  </option>
                ))}
              </select>
            </div>
          ) : null}
          <div className="field">
            <label htmlFor="sched-days">Dias abertos/sem</label>
            <input
              id="sched-days"
              type="number"
              min={1}
              max={7}
              className="input"
              value={openingDays}
              onChange={(e) => setOpeningDays(Number(e.target.value) || 1)}
            />
          </div>
          <div className="field">
            <label htmlFor="sched-hours">Horas/dia</label>
            <input
              id="sched-hours"
              type="number"
              min={1}
              max={24}
              step={0.5}
              className="input"
              value={openingHoursPerDay}
              onChange={(e) => setOpeningHoursPerDay(Number(e.target.value) || 1)}
            />
          </div>
          <div className="field">
            <label htmlFor="sched-people">Pessoas/dia (meta)</label>
            <input
              id="sched-people"
              type="number"
              min={1}
              max={50}
              className="input"
              value={requiredPeoplePerDay}
              onChange={(e) => setRequiredPeoplePerDay(Number(e.target.value) || 1)}
            />
          </div>
          <div className="field">
            <label htmlFor="sched-limit">Limite semanal (h)</label>
            <select
              id="sched-limit"
              className="select"
              value={weeklyHourLimit}
              onChange={(e) => setWeeklyHourLimit(Number(e.target.value))}
            >
              <option value={44}>44h</option>
              <option value={42}>42h</option>
              <option value={40}>40h</option>
              <option value={36}>36h</option>
            </select>
          </div>
        </div>

        <div className="coverage-strip" aria-label="Cobertura por dia da semana">
          {analysis.dailyCoverage.map((day) => (
            <div
              key={day.day}
              className={`coverage-day ${day.status === "deficit" ? "coverage-day--deficit" : "coverage-day--ok"}`}
            >
              <div className="coverage-day__head">
                <span>{day.label}</span>
                <span className={`badge ${day.status === "deficit" ? "badge--warning" : "badge--success"}`}>
                  {day.activeCount}/{day.targetPeople}
                </span>
              </div>
              <div className="progress-bar">
                <span
                  className={`progress-bar__fill ${day.status === "deficit" ? "progress-bar__fill--warning" : "progress-bar__fill--success"}`}
                  style={{
                    width: `${day.targetHours > 0 ? Math.min(100, (day.coveredHours / day.targetHours) * 100) : 100}%`,
                  }}
                />
              </div>
              <div className="coverage-day__meta">
                {day.coveredHours}h / {day.targetHours}h
              </div>
            </div>
          ))}
        </div>
      </section>

      {analysis.alerts.length > 0 ? (
        <div className="stack-sm" role="alert" aria-label="Alertas da escala">
          {analysis.alerts.map((alert, idx) => (
            <div key={`${alert.code}-${idx}`} className={`alert alert--${alert.severity === "error" ? "error" : "warning"}`}>
              <Icon name="alert" size={18} />
              <span>{alert.message}</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="alert alert--success">
          <Icon name="check" size={18} />
          <span>Escala equilibrada: sem violações de folga ou lacunas de cobertura detectadas.</span>
        </div>
      )}

      <section className="panel stack-md">
        <div className="panel__header" style={{ marginBottom: 0 }}>
          <div>
            <h3>Grade semanal ({analysis.coveragePercent}% da meta de horas)</h3>
            <p className="panel__subtitle">
              {analysis.totalCoveredHours}h cobertas de {analysis.totalTargetHours}h planejadas.
            </p>
          </div>
          <div className="action-row">
            <button type="button" className="button button--small button--outline" onClick={addRow}>
              <Icon name="plus" size={15} /> Adicionar pessoa
            </button>
            {scheduleId && initialUser ? (
              <>
                <a href={`/api/schedules/${scheduleId}/export?format=csv`} className="button button--small button--outline">
                  <Icon name="download" size={15} /> CSV (servidor)
                </a>
                <a href={`/api/schedules/${scheduleId}/export?format=json`} className="button button--small button--outline">
                  <Icon name="download" size={15} /> JSON
                </a>
              </>
            ) : (
              <>
                <button type="button" className="button button--small button--outline" onClick={downloadLocalCsv}>
                  <Icon name="download" size={15} /> CSV
                </button>
                <button type="button" className="button button--small button--outline" onClick={downloadLocalJson}>
                  <Icon name="download" size={15} /> JSON
                </button>
              </>
            )}
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Colaborador</th>
                <th>Cargo</th>
                {WEEK_DAYS.map((day) => (
                  <th key={day}>{WEEK_DAY_LABELS[day]}</th>
                ))}
                <th>Resumo</th>
                <th>Ação</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => {
                const summary = analysis.employeeSummaries[index];
                return (
                  <tr key={row.id}>
                    <td>
                      <input
                        className="input"
                        style={{ minWidth: 145, minHeight: 36, padding: "6px 10px" }}
                        value={row.employeeName}
                        aria-label={`Nome do colaborador ${index + 1}`}
                        onChange={(e) => updateRow(index, { employeeName: e.target.value })}
                      />
                    </td>
                    <td>
                      <input
                        className="input"
                        style={{ minWidth: 120, minHeight: 36, padding: "6px 10px" }}
                        value={row.role}
                        aria-label={`Cargo do colaborador ${index + 1}`}
                        onChange={(e) => updateRow(index, { role: e.target.value })}
                      />
                    </td>
                    {WEEK_DAYS.map((day) => {
                      const val = row.shifts[day] ?? "Folga";
                      const rest = isRestShift(val);
                      const options = SHIFT_PRESETS.includes(val as (typeof SHIFT_PRESETS)[number])
                        ? SHIFT_PRESETS
                        : [val, ...SHIFT_PRESETS];
                      return (
                        <td key={day}>
                          <select
                            className={`shift-select ${rest ? "shift-select--rest" : ""}`}
                            value={val}
                            aria-label={`${row.employeeName} — ${WEEK_DAY_LABELS[day]}`}
                            onChange={(e) => updateShift(index, day, e.target.value)}
                          >
                            {options.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </td>
                      );
                    })}
                    <td style={{ whiteSpace: "nowrap" }}>
                      <strong>{summary?.weeklyHours ?? 0}h</strong>
                      <div className="field__hint">
                        {summary?.workDays ?? 0}d / {summary?.restDays ?? 0} folgas
                      </div>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="button button--small button--danger"
                        onClick={() => removeRow(index)}
                        disabled={rows.length <= 1}
                        aria-label={`Remover ${row.employeeName}`}
                      >
                        <Icon name="trash" size={14} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {!initialUser ? (
          <p className="field__hint">
            Dica: <Link href="/login?next=/escalas" className="text-link">entre na sua conta</Link> para salvar escalas no banco e carregar equipes cadastradas.
          </p>
        ) : null}
      </section>
    </div>
  );
}
