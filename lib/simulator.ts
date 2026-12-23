import {
  calculateEmployerCostBreakdown,
  calculateOvertimeAlternative,
  type EmployerCostBreakdown,
  type OvertimeAlternative,
  type TaxSettings,
} from "./taxation.ts";

export const DIVISORS_BY_WEEKLY_HOURS = {
  44: 220,
  42: 210,
  40: 200,
} as const;

export const WEEKLY_HOUR_SCENARIOS = [44, 42, 40] as const;

export type WeeklyHourScenario = (typeof WEEKLY_HOUR_SCENARIOS)[number];

export interface SimulationInputs {
  openingDays: number;
  openingHoursPerDay: number;
  requiredPeopleAtOnce: number;
  currentEmployees: number;
  averageMonthlySalary: number;
  includeCharges?: boolean;
  chargesPercent?: number;
  taxSettings?: TaxSettings;
}

export interface ScenarioResult {
  weeklyHours: WeeklyHourScenario;
  divisor: number;
  requiredWeeklyHours: number;
  availableWeeklyHours: number;
  uncoveredHours: number;
  spareHours: number;
  fullTimeEquivalent: number;
  hourlyReference: number;
  grossSalaryEquivalent: number;
  estimatedWithCharges: number;
  chargesPercentApplied: number;
  taxBreakdown?: EmployerCostBreakdown;
  overtimeAlternative?: OvertimeAlternative;
}

export interface SimulationResult {
  requiredWeeklyHours: number;
  scenarios: ScenarioResult[];
  currentTeamCost?: EmployerCostBreakdown;
}

export type SimulationField =
  | "openingDays"
  | "openingHoursPerDay"
  | "requiredPeopleAtOnce"
  | "currentEmployees"
  | "averageMonthlySalary";

export const DEFAULT_CHARGES_PERCENT = 68;

export const DEFAULT_SIMULATION_INPUTS: SimulationInputs = {
  openingDays: 7,
  openingHoursPerDay: 12,
  requiredPeopleAtOnce: 1,
  currentEmployees: 2,
  averageMonthlySalary: 1621,
  includeCharges: false,
  chargesPercent: DEFAULT_CHARGES_PERCENT,
};

export const SIMULATION_FIELD_RULES: Record<
  SimulationField,
  { label: string; min: number; max: number; step: number }
> = {
  openingDays: { label: "Dias aberto por semana", min: 1, max: 7, step: 1 },
  openingHoursPerDay: { label: "Horas aberto por dia", min: 1, max: 24, step: 0.5 },
  requiredPeopleAtOnce: { label: "Pessoas necessárias ao mesmo tempo", min: 1, max: 50, step: 1 },
  currentEmployees: { label: "Pessoas na equipe atual", min: 1, max: 100, step: 1 },
  averageMonthlySalary: { label: "Salário bruto mensal médio", min: 1, max: 100000, step: 0.01 },
};

export function validateChargesPercent(value: number): string | undefined {
  if (!Number.isFinite(value) || value < 0 || value > 120) {
    return "Informe um percentual de encargos entre 0% e 120%.";
  }
  return undefined;
}

export function validateSimulationField(field: SimulationField, value: number): string | undefined {
  const rule = SIMULATION_FIELD_RULES[field];

  if (!Number.isFinite(value) || value < rule.min || value > rule.max) {
    return `Informe um valor entre ${rule.min} e ${rule.max}.`;
  }

  const stepPosition = (value - rule.min) / rule.step;
  if (Math.abs(stepPosition - Math.round(stepPosition)) > 1e-7) {
    return `Use incrementos de ${rule.step}.`;
  }

  return undefined;
}

export function validateSimulationInputs(inputs: SimulationInputs): string[] {
  const errors: string[] = [];

  for (const [field, rule] of Object.entries(SIMULATION_FIELD_RULES) as [
    SimulationField,
    (typeof SIMULATION_FIELD_RULES)[SimulationField],
  ][]) {
    const error = validateSimulationField(field, inputs[field]);
    if (error) {
      errors.push(`${rule.label}: ${error.charAt(0).toLowerCase()}${error.slice(1)}`);
    }
  }

  if (inputs.includeCharges && inputs.chargesPercent !== undefined) {
    const chargesError = validateChargesPercent(inputs.chargesPercent);
    if (chargesError) {
      errors.push(`Encargos estimados: ${chargesError.charAt(0).toLowerCase()}${chargesError.slice(1)}`);
    }
  }

  return errors;
}

export function calculateSimulation(inputs: SimulationInputs): SimulationResult | null {
  if (validateSimulationInputs(inputs).length > 0) {
    return null;
  }

  const requiredWeeklyHours =
    inputs.openingDays * inputs.openingHoursPerDay * inputs.requiredPeopleAtOnce;

  const fallbackChargesPercent =
    inputs.includeCharges && Number.isFinite(inputs.chargesPercent)
      ? Math.max(0, Math.min(120, inputs.chargesPercent ?? DEFAULT_CHARGES_PERCENT))
      : 0;

  const currentTeamCost = inputs.taxSettings
    ? calculateEmployerCostBreakdown(
        inputs.averageMonthlySalary * inputs.currentEmployees,
        inputs.taxSettings,
        inputs.currentEmployees,
      )
    : undefined;

  const scenarios = WEEKLY_HOUR_SCENARIOS.map((weeklyHours): ScenarioResult => {
    const divisor = DIVISORS_BY_WEEKLY_HOURS[weeklyHours];
    const availableWeeklyHours = inputs.currentEmployees * weeklyHours;
    const uncoveredHours = Math.max(0, requiredWeeklyHours - availableWeeklyHours);
    const spareHours = Math.max(0, availableWeeklyHours - requiredWeeklyHours);
    const fullTimeEquivalent = requiredWeeklyHours / weeklyHours;
    const hourlyReference = inputs.averageMonthlySalary / divisor;
    const grossSalaryEquivalent =
      (uncoveredHours / weeklyHours) * inputs.averageMonthlySalary;

    if (inputs.taxSettings) {
      const fteNeeded = uncoveredHours / weeklyHours;
      const taxBreakdown =
        uncoveredHours > 0
          ? calculateEmployerCostBreakdown(
              grossSalaryEquivalent,
              inputs.taxSettings,
              Math.max(0.01, fteNeeded),
            )
          : undefined;
      const overtimeAlternative =
        uncoveredHours > 0 && taxBreakdown
          ? calculateOvertimeAlternative({
              uncoveredWeeklyHours: uncoveredHours,
              hourlyReference,
              settings: inputs.taxSettings,
              hiringMonthlyCost: taxBreakdown.totalEmployerMonthly,
            })
          : undefined;

      return {
        weeklyHours,
        divisor,
        requiredWeeklyHours,
        availableWeeklyHours,
        uncoveredHours,
        spareHours,
        fullTimeEquivalent,
        hourlyReference,
        grossSalaryEquivalent,
        estimatedWithCharges: taxBreakdown?.totalEmployerMonthly ?? 0,
        chargesPercentApplied: taxBreakdown?.totalChargesPercent ?? 0,
        taxBreakdown,
        overtimeAlternative,
      };
    }

    const estimatedWithCharges =
      grossSalaryEquivalent * (1 + fallbackChargesPercent / 100);

    return {
      weeklyHours,
      divisor,
      requiredWeeklyHours,
      availableWeeklyHours,
      uncoveredHours,
      spareHours,
      fullTimeEquivalent,
      hourlyReference,
      grossSalaryEquivalent,
      estimatedWithCharges,
      chargesPercentApplied: fallbackChargesPercent,
    };
  });

  return { requiredWeeklyHours, scenarios, currentTeamCost };
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatHours(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    maximumFractionDigits: 1,
  }).format(value);
}
