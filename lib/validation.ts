import {
  DEFAULT_CHARGES_PERCENT,
  validateChargesPercent,
  validateSimulationInputs,
  type SimulationInputs,
} from "@/lib/simulator";
import { WEEK_DAYS, type ScheduleRow, type ScheduleShifts } from "@/lib/schedule";
import { DEFAULT_TAX_SETTINGS, isValidTaxRegime, type TaxSettings } from "@/lib/taxation";

export interface ValidationResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
  details?: string[];
}

export const SEGMENT_OPTIONS = [
  { slug: "lojas-e-mercados", label: "Lojas e mercados" },
  { slug: "farmacias", label: "Farmácias" },
  { slug: "bares-e-restaurantes", label: "Bares e restaurantes" },
  { slug: "servicos-continuos", label: "Serviços contínuos" },
  { slug: "mei-me-epp", label: "MEIs, MEs e EPPs" },
  { slug: "rh-e-dp", label: "RH e departamento pessoal" },
] as const;

export const ALLOWED_SEGMENTS = new Set<string>(SEGMENT_OPTIONS.map((item) => item.slug));

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function asTrimmedString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function asFiniteNumber(value: unknown): number {
  if (typeof value === "number") return value;
  if (typeof value === "string" && value.trim() !== "") return Number(value);
  return Number.NaN;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 160;
}

export function validateRegisterInput(raw: unknown): ValidationResult<{
  name: string;
  email: string;
  password: string;
  companyName: string;
}> {
  const body = asRecord(raw);
  if (!body) return { ok: false, error: "Dados inválidos." };

  const name = asTrimmedString(body.name);
  const email = asTrimmedString(body.email).toLowerCase();
  const password = typeof body.password === "string" ? body.password : "";
  const companyName = asTrimmedString(body.companyName);

  const details: string[] = [];
  if (name.length < 2 || name.length > 80) details.push("Informe um nome entre 2 e 80 caracteres.");
  if (!isValidEmail(email)) details.push("Informe um e-mail válido.");
  if (password.length < 8 || password.length > 128) details.push("A senha deve ter entre 8 e 128 caracteres.");
  if (companyName.length > 100) details.push("O nome da empresa deve ter no máximo 100 caracteres.");

  if (details.length > 0) return { ok: false, error: details[0], details };
  return { ok: true, data: { name, email, password, companyName } };
}

export function validateLoginInput(raw: unknown): ValidationResult<{ email: string; password: string }> {
  const body = asRecord(raw);
  if (!body) return { ok: false, error: "Dados inválidos." };

  const email = asTrimmedString(body.email).toLowerCase();
  const password = typeof body.password === "string" ? body.password : "";

  if (!isValidEmail(email) || password.length < 1) {
    return { ok: false, error: "Informe e-mail e senha válidos." };
  }
  return { ok: true, data: { email, password } };
}

export function validateSimulationPayload(
  raw: unknown,
  partial = false,
): ValidationResult<{
  name: string;
  segment: string;
  inputs: SimulationInputs;
  notes: string;
}> {
  const body = asRecord(raw);
  if (!body) return { ok: false, error: "Dados da simulação inválidos." };

  const name = asTrimmedString(body.name);
  const segment = asTrimmedString(body.segment) || "lojas-e-mercados";
  const notes = asTrimmedString(body.notes).slice(0, 1000);

  if (!partial && (name.length < 2 || name.length > 120)) {
    return { ok: false, error: "Informe um nome de cenário entre 2 e 120 caracteres." };
  }
  if (!ALLOWED_SEGMENTS.has(segment)) {
    return { ok: false, error: "Segmento selecionado não é reconhecido." };
  }

  const inputsSource = asRecord(body.inputs) ?? body;
  const rawTax = asRecord(inputsSource.taxSettings);
  let taxSettings: TaxSettings | undefined;
  if (rawTax) {
    const regimeRaw = asTrimmedString(rawTax.regime);
    if (!isValidTaxRegime(regimeRaw)) {
      return { ok: false, error: "Regime tributário selecionado não é reconhecido." };
    }
    const ratRate = rawTax.ratRate !== undefined ? asFiniteNumber(rawTax.ratRate) : DEFAULT_TAX_SETTINGS.ratRate;
    const fap = rawTax.fap !== undefined ? asFiniteNumber(rawTax.fap) : DEFAULT_TAX_SETTINGS.fap;
    const terceirosRate =
      rawTax.terceirosRate !== undefined ? asFiniteNumber(rawTax.terceirosRate) : DEFAULT_TAX_SETTINGS.terceirosRate;
    const vtMonthlyTotal =
      rawTax.vtMonthlyTotal !== undefined ? asFiniteNumber(rawTax.vtMonthlyTotal) : 0;
    const vrMonthlyCompany =
      rawTax.vrMonthlyCompany !== undefined ? asFiniteNumber(rawTax.vrMonthlyCompany) : 0;

    if (!Number.isFinite(ratRate) || ratRate < 1 || ratRate > 3) {
      return { ok: false, error: "Alíquota RAT deve estar entre 1% e 3%." };
    }
    if (!Number.isFinite(fap) || fap < 0.5 || fap > 2) {
      return { ok: false, error: "FAP deve estar entre 0,5 e 2,0." };
    }
    if (!Number.isFinite(terceirosRate) || terceirosRate < 0 || terceirosRate > 10) {
      return { ok: false, error: "Alíquota de Terceiros deve estar entre 0% e 10%." };
    }
    if (!Number.isFinite(vtMonthlyTotal) || vtMonthlyTotal < 0 || vtMonthlyTotal > 5000) {
      return { ok: false, error: "Vale-transporte deve estar entre R$ 0 e R$ 5.000." };
    }
    if (!Number.isFinite(vrMonthlyCompany) || vrMonthlyCompany < 0 || vrMonthlyCompany > 5000) {
      return { ok: false, error: "Vale-alimentação/refeição deve estar entre R$ 0 e R$ 5.000." };
    }

    taxSettings = {
      regime: regimeRaw,
      ratRate,
      fap,
      terceirosRate,
      includeProvisions: rawTax.includeProvisions !== false,
      includeFgtsFineProvision: rawTax.includeFgtsFineProvision !== false,
      vtMonthlyTotal,
      vrMonthlyCompany,
    };
  }

  const inputs: SimulationInputs = {
    openingDays: asFiniteNumber(inputsSource.openingDays),
    openingHoursPerDay: asFiniteNumber(inputsSource.openingHoursPerDay),
    requiredPeopleAtOnce: asFiniteNumber(inputsSource.requiredPeopleAtOnce),
    currentEmployees: asFiniteNumber(inputsSource.currentEmployees),
    averageMonthlySalary: asFiniteNumber(inputsSource.averageMonthlySalary),
    includeCharges: Boolean(inputsSource.includeCharges),
    chargesPercent:
      inputsSource.chargesPercent !== undefined
        ? asFiniteNumber(inputsSource.chargesPercent)
        : DEFAULT_CHARGES_PERCENT,
    ...(taxSettings ? { taxSettings } : {}),
  };

  const errors = validateSimulationInputs(inputs);
  if (inputs.includeCharges && inputs.chargesPercent !== undefined) {
    const cErr = validateChargesPercent(inputs.chargesPercent);
    if (cErr && !errors.some((e) => e.includes("Encargos"))) errors.push(cErr);
  }
  if (errors.length > 0) {
    return { ok: false, error: errors[0], details: errors };
  }

  return { ok: true, data: { name: name || "Cenário 5x2", segment, inputs, notes } };
}

export function validateTeamPayload(raw: unknown): ValidationResult<{
  name: string;
  segment: string;
  description: string;
}> {
  const body = asRecord(raw);
  if (!body) return { ok: false, error: "Dados da equipe inválidos." };

  const name = asTrimmedString(body.name);
  const segment = asTrimmedString(body.segment) || "lojas-e-mercados";
  const description = asTrimmedString(body.description).slice(0, 400);

  if (name.length < 2 || name.length > 100) {
    return { ok: false, error: "Informe um nome de equipe entre 2 e 100 caracteres." };
  }
  if (!ALLOWED_SEGMENTS.has(segment)) {
    return { ok: false, error: "Segmento inválido." };
  }

  return { ok: true, data: { name, segment, description } };
}

export function validateEmployeePayload(raw: unknown): ValidationResult<{
  teamId: string;
  name: string;
  role: string;
  weeklyHourLimit: number;
  monthlySalary: number;
}> {
  const body = asRecord(raw);
  if (!body) return { ok: false, error: "Dados do colaborador inválidos." };

  const teamId = asTrimmedString(body.teamId);
  const name = asTrimmedString(body.name);
  const role = asTrimmedString(body.role) || "Atendimento";
  const weeklyHourLimit =
    body.weeklyHourLimit !== undefined ? asFiniteNumber(body.weeklyHourLimit) : 42;
  const monthlySalary =
    body.monthlySalary !== undefined ? asFiniteNumber(body.monthlySalary) : 1500;

  if (!teamId) return { ok: false, error: "Selecione uma equipe para o colaborador." };
  if (name.length < 2 || name.length > 100) {
    return { ok: false, error: "Informe o nome do colaborador (2 a 100 caracteres)." };
  }
  if (role.length > 80) return { ok: false, error: "Cargo deve ter no máximo 80 caracteres." };
  if (!Number.isFinite(weeklyHourLimit) || weeklyHourLimit < 10 || weeklyHourLimit > 44) {
    return { ok: false, error: "Limite semanal deve ficar entre 10h e 44h." };
  }
  if (!Number.isFinite(monthlySalary) || monthlySalary < 0 || monthlySalary > 100000) {
    return { ok: false, error: "Salário deve ficar entre R$ 0 e R$ 100.000." };
  }

  return { ok: true, data: { teamId, name, role, weeklyHourLimit, monthlySalary } };
}

function normalizeRows(rawRows: unknown): ValidationResult<ScheduleRow[]> {
  if (!Array.isArray(rawRows) || rawRows.length === 0 || rawRows.length > 100) {
    return { ok: false, error: "A escala deve ter entre 1 e 100 colaboradores." };
  }

  const rows: ScheduleRow[] = [];
  for (let i = 0; i < rawRows.length; i += 1) {
    const item = asRecord(rawRows[i]);
    if (!item) return { ok: false, error: `Linha ${i + 1} da escala é inválida.` };

    const employeeName = asTrimmedString(item.employeeName);
    if (!employeeName || employeeName.length > 100) {
      return { ok: false, error: `Informe um nome válido para o colaborador na linha ${i + 1}.` };
    }

    const rawShifts = asRecord(item.shifts) ?? {};
    const shifts = WEEK_DAYS.reduce((acc, day) => {
      const value = asTrimmedString(rawShifts[day]) || "Folga";
      acc[day] = value.slice(0, 20);
      return acc;
    }, {} as ScheduleShifts);

    const limit =
      item.weeklyHourLimit !== undefined ? asFiniteNumber(item.weeklyHourLimit) : 42;
    rows.push({
      id: asTrimmedString(item.id) || `row-${i + 1}`,
      employeeName,
      role: asTrimmedString(item.role).slice(0, 80) || "Atendimento",
      weeklyHourLimit: Number.isFinite(limit) ? Math.max(10, Math.min(44, limit)) : 42,
      shifts,
    });
  }

  return { ok: true, data: rows };
}

export function validateSchedulePayload(raw: unknown): ValidationResult<{
  name: string;
  teamId: string | null;
  segment: string;
  openingDays: number;
  openingHoursPerDay: number;
  requiredPeoplePerDay: number;
  weeklyHourLimit: number;
  rows: ScheduleRow[];
}> {
  const body = asRecord(raw);
  if (!body) return { ok: false, error: "Dados da escala inválidos." };

  const name = asTrimmedString(body.name);
  const teamId = asTrimmedString(body.teamId) || null;
  const segment = asTrimmedString(body.segment) || "lojas-e-mercados";
  const openingDays = asFiniteNumber(body.openingDays ?? 7);
  const openingHoursPerDay = asFiniteNumber(body.openingHoursPerDay ?? 12);
  const requiredPeoplePerDay = asFiniteNumber(body.requiredPeoplePerDay ?? 1);
  const weeklyHourLimit = asFiniteNumber(body.weeklyHourLimit ?? 42);

  if (name.length < 2 || name.length > 120) {
    return { ok: false, error: "Informe um nome para a escala (2 a 120 caracteres)." };
  }
  if (!ALLOWED_SEGMENTS.has(segment)) {
    return { ok: false, error: "Segmento inválido." };
  }
  if (!Number.isFinite(openingDays) || openingDays < 1 || openingDays > 7) {
    return { ok: false, error: "Dias de operação devem ficar entre 1 e 7." };
  }
  if (!Number.isFinite(openingHoursPerDay) || openingHoursPerDay < 1 || openingHoursPerDay > 24) {
    return { ok: false, error: "Horas por dia devem ficar entre 1 e 24." };
  }
  if (!Number.isFinite(requiredPeoplePerDay) || requiredPeoplePerDay < 1 || requiredPeoplePerDay > 50) {
    return { ok: false, error: "Pessoas necessárias por dia devem ficar entre 1 e 50." };
  }
  if (!Number.isFinite(weeklyHourLimit) || weeklyHourLimit < 20 || weeklyHourLimit > 44) {
    return { ok: false, error: "Limite semanal deve ficar entre 20h e 44h." };
  }

  const rowsResult = normalizeRows(body.rows);
  if (!rowsResult.ok || !rowsResult.data) {
    return { ok: false, error: rowsResult.error };
  }

  return {
    ok: true,
    data: {
      name,
      teamId,
      segment,
      openingDays: Math.round(openingDays),
      openingHoursPerDay,
      requiredPeoplePerDay: Math.round(requiredPeoplePerDay),
      weeklyHourLimit,
      rows: rowsResult.data,
    },
  };
}

export function validateLeadPayload(raw: unknown): ValidationResult<{
  name: string;
  email: string;
  companyName: string;
  phone: string;
  plan: "basico" | "pro";
  billingCycle: "mensal" | "anual";
  teamSize: string;
  message: string;
}> {
  const body = asRecord(raw);
  if (!body) return { ok: false, error: "Dados do contato inválidos." };

  const name = asTrimmedString(body.name);
  const email = asTrimmedString(body.email).toLowerCase();
  const companyName = asTrimmedString(body.companyName).slice(0, 120);
  const phone = asTrimmedString(body.phone).slice(0, 40);
  const plan = asTrimmedString(body.plan) === "basico" ? "basico" : "pro";
  const billingCycle = asTrimmedString(body.billingCycle) === "anual" ? "anual" : "mensal";
  const teamSize = asTrimmedString(body.teamSize).slice(0, 40) || "2 a 10 pessoas";
  const message = asTrimmedString(body.message).slice(0, 1000);

  if (name.length < 2 || name.length > 100) {
    return { ok: false, error: "Informe seu nome (2 a 100 caracteres)." };
  }
  if (!isValidEmail(email)) {
    return { ok: false, error: "Informe um e-mail válido." };
  }
  if (companyName.length < 2) {
    return { ok: false, error: "Informe o nome da sua empresa ou operação." };
  }

  return {
    ok: true,
    data: { name, email, companyName, phone, plan, billingCycle, teamSize, message },
  };
}
