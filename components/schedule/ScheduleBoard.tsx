"use client";

import { useMemo, useState } from "react";
import AgendaSummary from "./AgendaSummary";
import MonthlyCalendar from "./MonthlyCalendar";
import { sampleSchedule } from "./scheduleData";
import type { ScheduleWorker, Weekday } from "./types";
import { useSimulation } from "@/components/simulator/SimulationProvider";
import {
  calculateMonthlyAgenda,
  DEFAULT_SIMULATION_INPUTS,
  validateSimulationInputs,
} from "@/lib/simulator";

const weekdayByUtcDay: Weekday[] = [
  "sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday",
];

function createWorkers(employeeCount: number): ScheduleWorker[] {
  const count = Number.isFinite(employeeCount)
    ? Math.min(100, Math.max(1, Math.floor(employeeCount)))
    : DEFAULT_SIMULATION_INPUTS.currentEmployees;

  return Array.from({ length: count }, (_, index) => {
    const sample = sampleSchedule[index % sampleSchedule.length];
    return index < sampleSchedule.length
      ? sample
      : { ...sample, id: `worker-${index + 1}`, name: `Trabalhador ${index + 1}` };
  });
}

function dateKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

function buildMonthWeeks(month: string) {
  const [year, monthNumber] = month.split("-").map(Number);
  const monthIndex = monthNumber - 1;
  const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const firstDayOffset = (new Date(Date.UTC(year, monthIndex, 1)).getUTCDay() + 6) % 7;
  const dates: Date[] = Array.from({ length: daysInMonth }, (_, index) =>
    new Date(Date.UTC(year, monthIndex, index + 1)),
  );
  const cells: Array<Date | null> = [
    ...Array.from({ length: firstDayOffset }, () => null),
    ...dates,
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const weeks: Array<Array<Date | null>> = [];
  for (let index = 0; index < cells.length; index += 7) {
    weeks.push(cells.slice(index, index + 7));
  }

  return { daysInMonth, dates, weeks };
}

function shiftForDate(worker: ScheduleWorker, date: Date) {
  const weekday = weekdayByUtcDay[date.getUTCDay()];
  const entry = worker.schedule[weekday];
  if (entry.kind === "shift") return entry;
  return Object.values(worker.schedule).find((candidate) => candidate.kind === "shift")!;
}

export default function ScheduleBoard() {
  const { inputs } = useSimulation();
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [selectedWorkerId, setSelectedWorkerId] = useState(sampleSchedule[0].id);
  const [overrides, setOverrides] = useState<Record<string, boolean>>({});
  const workers = useMemo(() => createWorkers(inputs.currentEmployees), [inputs.currentEmployees]);
  const selectedWorker = workers.find((worker) => worker.id === selectedWorkerId) ?? workers[0];
  const { daysInMonth, dates, weeks } = useMemo(() => buildMonthWeeks(month), [month]);
  const monthDate = useMemo(() => new Date(`${month}-01T00:00:00.000Z`), [month]);
  const monthLabel = useMemo(() => new Intl.DateTimeFormat("pt-BR", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(monthDate), [monthDate]);
  const validationErrors = useMemo(() => validateSimulationInputs(inputs), [inputs]);

  function isWorking(worker: ScheduleWorker, date: Date) {
    const key = `${worker.id}:${dateKey(date)}`;
    if (Object.prototype.hasOwnProperty.call(overrides, key)) return overrides[key];
    return worker.schedule[weekdayByUtcDay[date.getUTCDay()]].kind === "shift";
  }

  const scheduledHours = useMemo(() => workers.reduce((total, worker) => {
    return total + dates.reduce((workerTotal, date) => {
      if (!isWorking(worker, date)) return workerTotal;
      return workerTotal + shiftForDate(worker, date).hours;
    }, 0);
  }, 0), [workers, dates, overrides]);

  const result = useMemo(() => {
    if (validationErrors.length > 0) return null;
    return calculateMonthlyAgenda({
      daysInMonth,
      openingDays: inputs.openingDays,
      openingHoursPerDay: inputs.openingHoursPerDay,
      requiredPeopleAtOnce: inputs.requiredPeopleAtOnce,
      averageMonthlySalary: inputs.averageMonthlySalary,
      scheduledHours,
    });
  }, [
    daysInMonth,
    inputs.openingDays,
    inputs.openingHoursPerDay,
    inputs.requiredPeopleAtOnce,
    inputs.averageMonthlySalary,
    scheduledHours,
    validationErrors,
  ]);

  function moveMonth(offset: number) {
    const next = new Date(Date.UTC(monthDate.getUTCFullYear(), monthDate.getUTCMonth() + offset, 1));
    setMonth(next.toISOString().slice(0, 7));
  }

  function toggleDate(date: Date) {
    const key = `${selectedWorker.id}:${dateKey(date)}`;
    const currentlyWorking = isWorking(selectedWorker, date);
    setOverrides((current) => ({ ...current, [key]: !currentlyWorking }));
  }

  return (
    <div className="schedule-board">
      <div className="schedule-board__header">
        <div>
          <p className="schedule-board__kicker">AGENDA DEMONSTRATIVA</p>
          <h3>Agenda mensal por trabalhador</h3>
        </div>
        <button className="agenda-reset-button" type="button" onClick={() => setOverrides({})}>
          Restaurar exemplo
        </button>
      </div>

      <div className="agenda-controls">
        <div className="agenda-month-picker" role="group" aria-label="Navegação do calendário">
          <button type="button" aria-label="Mês anterior" onClick={() => moveMonth(-1)}>‹</button>
          <h4 aria-live="polite">{monthLabel}</h4>
          <button type="button" aria-label="Próximo mês" onClick={() => moveMonth(1)}>›</button>
        </div>
        <label className="agenda-worker-picker" htmlFor="agenda-worker">
          Trabalhador
          <select
            id="agenda-worker"
            value={selectedWorker.id}
            onChange={(event) => setSelectedWorkerId(event.currentTarget.value)}
          >
            {workers.map((worker) => <option value={worker.id} key={worker.id}>{worker.name}</option>)}
          </select>
        </label>
      </div>

      <MonthlyCalendar
        monthLabel={monthLabel}
        worker={selectedWorker}
        weeks={weeks}
        isWorking={(date) => isWorking(selectedWorker, date)}
        getShiftLabel={(date) => shiftForDate(selectedWorker, date).label}
        onToggle={toggleDate}
      />

      <ul className="schedule-board__legend" aria-label="Legenda da agenda">
        <li><i className="schedule-legend__swatch schedule-legend__swatch--shift" aria-hidden="true" /> Turno de trabalho</li>
        <li><i className="schedule-legend__swatch schedule-legend__swatch--rest" aria-hidden="true" /> Folga</li>
        <li className="agenda-legend__hint">Selecione uma data para alternar entre turno e folga.</li>
      </ul>

      {result ? (
        <AgendaSummary result={result} />
      ) : (
        <div className="simulator-validation agenda-validation" role="alert">
          <strong>Revise os valores do simulador para calcular o mês.</strong>
          <ul>{validationErrors.map((error) => <li key={error}>{error}</li>)}</ul>
        </div>
      )}

      <p className="agenda-privacy-note">As datas alteradas ficam apenas nesta página durante a demonstração. Nada é enviado ou salvo.</p>
    </div>
  );
}
