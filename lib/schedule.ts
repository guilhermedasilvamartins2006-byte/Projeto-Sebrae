export const WEEK_DAYS = ["seg", "ter", "qua", "qui", "sex", "sab", "dom"] as const;

export type WeekDay = (typeof WEEK_DAYS)[number];

export const WEEK_DAY_LABELS: Record<WeekDay, string> = {
  seg: "Seg",
  ter: "Ter",
  qua: "Qua",
  qui: "Qui",
  sex: "Sex",
  sab: "Sáb",
  dom: "Dom",
};

export const SHIFT_PRESETS = [
  "Folga",
  "06:00-14:00",
  "08:00-16:00",
  "09:00-17:00",
  "10:00-18:00",
  "12:00-20:00",
  "14:00-22:00",
  "16:00-23:59",
] as const;

export type ScheduleShifts = Record<WeekDay, string>;

export interface ScheduleRow {
  id: string;
  employeeName: string;
  role: string;
  weeklyHourLimit: number;
  shifts: ScheduleShifts;
}

export interface DailyCoverage {
  day: WeekDay;
  label: string;
  activeCount: number;
  coveredHours: number;
  targetPeople: number;
  targetHours: number;
  status: "ok" | "deficit" | "surplus";
}

export interface ScheduleAlert {
  severity: "warning" | "error" | "info";
  code: "COVERAGE_GAP" | "REST_VIOLATION" | "HOURS_EXCEEDED" | "ZERO_COVERAGE";
  message: string;
  target?: string;
}

export interface ScheduleAnalysis {
  dailyCoverage: DailyCoverage[];
  totalCoveredHours: number;
  totalTargetHours: number;
  coveragePercent: number;
  employeeSummaries: {
    id: string;
    employeeName: string;
    workDays: number;
    restDays: number;
    weeklyHours: number;
  }[];
  alerts: ScheduleAlert[];
  isBalanced5x2: boolean;
}

export interface GenerateScheduleInput {
  employees: { id?: string; name: string; role?: string; weeklyHourLimit?: number }[];
  openingDays: number;
  openingHoursPerDay: number;
  requiredPeoplePerDay: number;
  weeklyHourLimit: number;
  primaryShift?: string;
  secondaryShift?: string;
}

export function isRestShift(value: string): boolean {
  const normalized = value.trim().toLowerCase();
  return normalized === "" || normalized === "folga" || normalized === "off" || normalized === "-";
}

export function parseShiftHours(value: string): number {
  if (isRestShift(value)) return 0;
  const cleaned = value.trim().replace("–", "-").replace("—", "-");
  const match = cleaned.match(/^(\d{1,2})(?::(\d{2}))?\s*-\s*(\d{1,2})(?::(\d{2}))?$/);
  if (!match) return 0;

  const startHour = Number(match[1]);
  const startMin = Number(match[2] ?? "0");
  const endHour = Number(match[3]);
  const endMin = Number(match[4] ?? "0");

  if (
    startHour > 23 ||
    startMin > 59 ||
    endHour > 24 ||
    endMin > 59 ||
    (endHour === 24 && endMin > 0)
  ) {
    return 0;
  }

  let startTotal = startHour * 60 + startMin;
  let endTotal = endHour * 60 + endMin;
  if (endTotal <= startTotal) {
    endTotal += 24 * 60;
  }
  const minutes = endTotal - startTotal;
  return Math.round((minutes / 60) * 100) / 100;
}

function formatHourValue(hour: number): string {
  const whole = Math.floor(hour) % 24;
  const mins = Math.round((hour - Math.floor(hour)) * 60);
  return `${String(whole).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

export function buildShiftLabel(startHour: number, durationHours: number): string {
  const clampedDuration = Math.max(4, Math.min(10, durationHours));
  const endHour = startHour + clampedDuration;
  if (endHour >= 24) {
    return `${formatHourValue(startHour)}-23:59`;
  }
  return `${formatHourValue(startHour)}-${formatHourValue(endHour)}`;
}

export function generateSuggested5x2Schedule(input: GenerateScheduleInput): ScheduleRow[] {
  const count = input.employees.length;
  if (count === 0) return [];

  const shiftDuration = Math.max(4, Math.min(9.5, input.weeklyHourLimit / 5));
  const openingDays = Math.max(1, Math.min(7, Math.round(input.openingDays)));
  const dailyHours = Math.max(1, Math.min(24, input.openingHoursPerDay));

  const primaryShift = input.primaryShift ?? buildShiftLabel(8, shiftDuration);
  const secondaryStart = dailyHours >= 12 ? Math.min(14, 8 + Math.max(2, dailyHours - shiftDuration)) : 10;
  const secondaryShift = input.secondaryShift ?? buildShiftLabel(secondaryStart, shiftDuration);

  return input.employees.map((employee, index) => {
    const restPairs: [number, number][] =
      openingDays <= 5
        ? [[5, 6]]
        : [
            [5, 6],
            [2, 3],
            [0, 1],
            [3, 4],
            [1, 2],
            [4, 5],
          ];

    const [restA, restB] = restPairs[index % restPairs.length];
    const assignedShift = index % 2 === 0 ? primaryShift : secondaryShift;

    const shifts = WEEK_DAYS.reduce((acc, day, dayIndex) => {
      if (openingDays < 7 && dayIndex >= openingDays) {
        acc[day] = "Folga";
      } else if (dayIndex === restA || dayIndex === restB) {
        acc[day] = "Folga";
      } else {
        acc[day] = assignedShift;
      }
      return acc;
    }, {} as ScheduleShifts);

    return {
      id: employee.id || `emp-${index + 1}`,
      employeeName: employee.name.trim() || `Colaborador ${index + 1}`,
      role: employee.role?.trim() || "Atendimento",
      weeklyHourLimit: employee.weeklyHourLimit ?? input.weeklyHourLimit,
      shifts,
    };
  });
}

export function analyzeSchedule(
  rows: ScheduleRow[],
  options: {
    openingDays: number;
    openingHoursPerDay: number;
    requiredPeoplePerDay: number;
    weeklyHourLimit: number;
  },
): ScheduleAnalysis {
  const alerts: ScheduleAlert[] = [];
  const openingDays = Math.max(1, Math.min(7, Math.round(options.openingDays)));
  const dailyTargetHours = options.openingHoursPerDay * options.requiredPeoplePerDay;

  const employeeSummaries = rows.map((row) => {
    let workDays = 0;
    let restDays = 0;
    let weeklyHours = 0;

    for (const day of WEEK_DAYS) {
      const value = row.shifts[day] ?? "Folga";
      if (isRestShift(value)) {
        restDays += 1;
      } else {
        workDays += 1;
        weeklyHours += parseShiftHours(value);
      }
    }

    weeklyHours = Math.round(weeklyHours * 100) / 100;

    if (restDays < 2) {
      alerts.push({
        severity: "error",
        code: "REST_VIOLATION",
        target: row.employeeName,
        message: `${row.employeeName} possui apenas ${restDays} folga(s) na semana (mínimo recomendado na escala 5x2: 2 folgas).`,
      });
    }

    const limit = row.weeklyHourLimit || options.weeklyHourLimit;
    if (weeklyHours > limit) {
      alerts.push({
        severity: "warning",
        code: "HOURS_EXCEEDED",
        target: row.employeeName,
        message: `${row.employeeName} soma ${weeklyHours}h semanais, acima do limite configurado de ${limit}h.`,
      });
    }

    return {
      id: row.id,
      employeeName: row.employeeName,
      workDays,
      restDays,
      weeklyHours,
    };
  });

  const dailyCoverage: DailyCoverage[] = WEEK_DAYS.map((day, idx) => {
    const isOpen = idx < openingDays;
    const targetPeople = isOpen ? options.requiredPeoplePerDay : 0;
    const targetHours = isOpen ? dailyTargetHours : 0;

    let activeCount = 0;
    let coveredHours = 0;
    for (const row of rows) {
      const shift = row.shifts[day] ?? "Folga";
      if (!isRestShift(shift)) {
        activeCount += 1;
        coveredHours += parseShiftHours(shift);
      }
    }
    coveredHours = Math.round(coveredHours * 100) / 100;

    let status: DailyCoverage["status"] = "ok";
    if (isOpen && activeCount === 0) {
      status = "deficit";
      alerts.push({
        severity: "error",
        code: "ZERO_COVERAGE",
        target: WEEK_DAY_LABELS[day],
        message: `${WEEK_DAY_LABELS[day]} está sem nenhum colaborador escalado durante a operação.`,
      });
    } else if (isOpen && (activeCount < targetPeople || coveredHours < targetHours)) {
      status = "deficit";
      alerts.push({
        severity: "warning",
        code: "COVERAGE_GAP",
        target: WEEK_DAY_LABELS[day],
        message: `${WEEK_DAY_LABELS[day]}: cobertura de ${activeCount} pessoa(s) / ${coveredHours}h contra meta de ${targetPeople} pessoa(s) / ${targetHours}h.`,
      });
    } else if (isOpen && coveredHours > targetHours + 0.5) {
      status = "surplus";
    }

    return {
      day,
      label: WEEK_DAY_LABELS[day],
      activeCount,
      coveredHours,
      targetPeople,
      targetHours,
      status,
    };
  });

  const totalCoveredHours = Math.round(
    dailyCoverage.reduce((sum, item) => sum + item.coveredHours, 0) * 100,
  ) / 100;
  const totalTargetHours = Math.round(
    dailyCoverage.reduce((sum, item) => sum + item.targetHours, 0) * 100,
  ) / 100;

  const coveragePercent =
    totalTargetHours <= 0 ? 100 : Math.min(100, Math.round((totalCoveredHours / totalTargetHours) * 100));

  const isBalanced5x2 = alerts.filter((a) => a.severity === "error" || a.severity === "warning").length === 0;

  return {
    dailyCoverage,
    totalCoveredHours,
    totalTargetHours,
    coveragePercent,
    employeeSummaries,
    alerts,
    isBalanced5x2,
  };
}

export function sanitizeCsvCell(raw: string | number | null | undefined): string {
  let value = String(raw ?? "");
  // Formula-injection protection for spreadsheet apps (Excel/LibreOffice/Sheets).
  if (/^[=+\-@\t\r]/.test(value)) {
    value = `'${value}`;
  }
  const escaped = value.replaceAll('"', '""');
  return `"${escaped}"`;
}

export function exportScheduleToCsv(
  scheduleName: string,
  rows: ScheduleRow[],
  analysis: ScheduleAnalysis,
): string {
  const header = [
    "Escala",
    "Colaborador",
    "Cargo",
    "Limite Semanal (h)",
    ...WEEK_DAYS.map((day) => WEEK_DAY_LABELS[day]),
    "Dias Trabalhados",
    "Folgas",
    "Total Horas",
  ];

  const lines = [header.map(sanitizeCsvCell).join(",")];

  rows.forEach((row, index) => {
    const summary = analysis.employeeSummaries[index];
    const line = [
      scheduleName,
      row.employeeName,
      row.role,
      row.weeklyHourLimit,
      ...WEEK_DAYS.map((day) => row.shifts[day] ?? "Folga"),
      summary?.workDays ?? 0,
      summary?.restDays ?? 0,
      summary?.weeklyHours ?? 0,
    ];
    lines.push(line.map(sanitizeCsvCell).join(","));
  });

  return lines.join("\r\n");
}
