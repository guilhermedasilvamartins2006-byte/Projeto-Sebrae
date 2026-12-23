import crypto from "node:crypto";
import { getDb } from "@/lib/db";
import {
  calculateSimulation,
  type SimulationInputs,
  type SimulationResult,
} from "@/lib/simulator";
import {
  analyzeSchedule,
  type ScheduleAnalysis,
  type ScheduleRow,
} from "@/lib/schedule";

export interface SimulationRecord {
  id: string;
  userId: string;
  name: string;
  segment: string;
  inputs: SimulationInputs;
  results: SimulationResult;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface TeamRecord {
  id: string;
  userId: string;
  name: string;
  segment: string;
  description: string;
  employeeCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface EmployeeRecord {
  id: string;
  userId: string;
  teamId: string;
  teamName?: string;
  name: string;
  role: string;
  weeklyHourLimit: number;
  monthlySalary: number;
  createdAt: string;
  updatedAt: string;
}

export interface ScheduleRecord {
  id: string;
  userId: string;
  teamId: string | null;
  teamName?: string | null;
  name: string;
  segment: string;
  openingDays: number;
  openingHoursPerDay: number;
  requiredPeoplePerDay: number;
  weeklyHourLimit: number;
  rows: ScheduleRow[];
  analysis: ScheduleAnalysis;
  createdAt: string;
  updatedAt: string;
}

export interface TemplateRecord {
  id: string;
  slug: string;
  name: string;
  segment: string;
  segmentLabel: string;
  summary: string;
  openingDays: number;
  openingHoursPerDay: number;
  requiredPeopleAtOnce: number;
  currentEmployees: number;
  averageMonthlySalary: number;
  weeklyHourLimit: number;
  recommendedShifts: string[];
  tips: string[];
}

export interface LeadRecord {
  id: string;
  name: string;
  email: string;
  companyName: string;
  phone: string;
  plan: string;
  billingCycle: string;
  teamSize: string;
  message: string;
  status: string;
  createdAt: string;
}

function mapSimulation(row: Record<string, unknown>): SimulationRecord {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    name: String(row.name),
    segment: String(row.segment),
    inputs: JSON.parse(String(row.inputs_json)) as SimulationInputs,
    results: JSON.parse(String(row.results_json)) as SimulationResult,
    notes: String(row.notes ?? ""),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function listSimulations(userId: string): SimulationRecord[] {
  const rows = getDb()
    .prepare("SELECT * FROM simulations WHERE user_id = ? ORDER BY updated_at DESC")
    .all(userId) as Record<string, unknown>[];
  return rows.map(mapSimulation);
}

export function getSimulation(userId: string, id: string): SimulationRecord | null {
  const row = getDb()
    .prepare("SELECT * FROM simulations WHERE id = ? AND user_id = ?")
    .get(id, userId) as Record<string, unknown> | undefined;
  return row ? mapSimulation(row) : null;
}

export function createSimulation(
  userId: string,
  input: { name: string; segment: string; inputs: SimulationInputs; notes: string },
): SimulationRecord {
  const results = calculateSimulation(input.inputs);
  if (!results) throw new Error("Parâmetros de simulação inválidos.");
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  getDb()
    .prepare(`
      INSERT INTO simulations (id, user_id, name, segment, inputs_json, results_json, notes, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      id,
      userId,
      input.name,
      input.segment,
      JSON.stringify(input.inputs),
      JSON.stringify(results),
      input.notes,
      now,
      now,
    );
  return getSimulation(userId, id)!;
}

export function updateSimulation(
  userId: string,
  id: string,
  input: { name: string; segment: string; inputs: SimulationInputs; notes: string },
): SimulationRecord | null {
  const existing = getSimulation(userId, id);
  if (!existing) return null;
  const results = calculateSimulation(input.inputs);
  if (!results) throw new Error("Parâmetros de simulação inválidos.");
  const now = new Date().toISOString();
  getDb()
    .prepare(`
      UPDATE simulations
      SET name = ?, segment = ?, inputs_json = ?, results_json = ?, notes = ?, updated_at = ?
      WHERE id = ? AND user_id = ?
    `)
    .run(
      input.name,
      input.segment,
      JSON.stringify(input.inputs),
      JSON.stringify(results),
      input.notes,
      now,
      id,
      userId,
    );
  return getSimulation(userId, id);
}

export function deleteSimulation(userId: string, id: string): boolean {
  const info = getDb()
    .prepare("DELETE FROM simulations WHERE id = ? AND user_id = ?")
    .run(id, userId);
  return info.changes > 0;
}

export function listTeams(userId: string): TeamRecord[] {
  const rows = getDb()
    .prepare(`
      SELECT t.*, COUNT(e.id) AS employee_count
      FROM teams t
      LEFT JOIN employees e ON e.team_id = t.id AND e.user_id = t.user_id
      WHERE t.user_id = ?
      GROUP BY t.id
      ORDER BY t.updated_at DESC
    `)
    .all(userId) as Record<string, unknown>[];
  return rows.map((row) => ({
    id: String(row.id),
    userId: String(row.user_id),
    name: String(row.name),
    segment: String(row.segment),
    description: String(row.description ?? ""),
    employeeCount: Number(row.employee_count ?? 0),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  }));
}

export function getTeam(userId: string, id: string): TeamRecord | null {
  const row = getDb()
    .prepare(`
      SELECT t.*, COUNT(e.id) AS employee_count
      FROM teams t
      LEFT JOIN employees e ON e.team_id = t.id AND e.user_id = t.user_id
      WHERE t.id = ? AND t.user_id = ?
      GROUP BY t.id
    `)
    .get(id, userId) as Record<string, unknown> | undefined;
  if (!row) return null;
  return {
    id: String(row.id),
    userId: String(row.user_id),
    name: String(row.name),
    segment: String(row.segment),
    description: String(row.description ?? ""),
    employeeCount: Number(row.employee_count ?? 0),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function createTeam(
  userId: string,
  input: { name: string; segment: string; description: string },
): TeamRecord {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  getDb()
    .prepare(`
      INSERT INTO teams (id, user_id, name, segment, description, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `)
    .run(id, userId, input.name, input.segment, input.description, now, now);
  return getTeam(userId, id)!;
}

export function updateTeam(
  userId: string,
  id: string,
  input: { name: string; segment: string; description: string },
): TeamRecord | null {
  if (!getTeam(userId, id)) return null;
  const now = new Date().toISOString();
  getDb()
    .prepare(`
      UPDATE teams SET name = ?, segment = ?, description = ?, updated_at = ?
      WHERE id = ? AND user_id = ?
    `)
    .run(input.name, input.segment, input.description, now, id, userId);
  return getTeam(userId, id);
}

export function deleteTeam(userId: string, id: string): boolean {
  const info = getDb()
    .prepare("DELETE FROM teams WHERE id = ? AND user_id = ?")
    .run(id, userId);
  return info.changes > 0;
}

export function listEmployees(userId: string, teamId?: string): EmployeeRecord[] {
  const query = teamId
    ? `
      SELECT e.*, t.name AS team_name
      FROM employees e
      JOIN teams t ON t.id = e.team_id
      WHERE e.user_id = ? AND e.team_id = ?
      ORDER BY e.name ASC
    `
    : `
      SELECT e.*, t.name AS team_name
      FROM employees e
      JOIN teams t ON t.id = e.team_id
      WHERE e.user_id = ?
      ORDER BY t.name ASC, e.name ASC
    `;

  const rows = (teamId
    ? getDb().prepare(query).all(userId, teamId)
    : getDb().prepare(query).all(userId)) as Record<string, unknown>[];

  return rows.map((row) => ({
    id: String(row.id),
    userId: String(row.user_id),
    teamId: String(row.team_id),
    teamName: String(row.team_name ?? ""),
    name: String(row.name),
    role: String(row.role),
    weeklyHourLimit: Number(row.weekly_hour_limit),
    monthlySalary: Number(row.monthly_salary),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  }));
}

export function createEmployee(
  userId: string,
  input: {
    teamId: string;
    name: string;
    role: string;
    weeklyHourLimit: number;
    monthlySalary: number;
  },
): EmployeeRecord | null {
  if (!getTeam(userId, input.teamId)) return null;
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  getDb()
    .prepare(`
      INSERT INTO employees (id, user_id, team_id, name, role, weekly_hour_limit, monthly_salary, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      id,
      userId,
      input.teamId,
      input.name,
      input.role,
      input.weeklyHourLimit,
      input.monthlySalary,
      now,
      now,
    );
  const rows = listEmployees(userId, input.teamId);
  return rows.find((item) => item.id === id) ?? null;
}

export function updateEmployee(
  userId: string,
  id: string,
  input: {
    teamId: string;
    name: string;
    role: string;
    weeklyHourLimit: number;
    monthlySalary: number;
  },
): EmployeeRecord | null {
  const existing = getDb()
    .prepare("SELECT id FROM employees WHERE id = ? AND user_id = ?")
    .get(id, userId);
  if (!existing || !getTeam(userId, input.teamId)) return null;
  const now = new Date().toISOString();
  getDb()
    .prepare(`
      UPDATE employees
      SET team_id = ?, name = ?, role = ?, weekly_hour_limit = ?, monthly_salary = ?, updated_at = ?
      WHERE id = ? AND user_id = ?
    `)
    .run(
      input.teamId,
      input.name,
      input.role,
      input.weeklyHourLimit,
      input.monthlySalary,
      now,
      id,
      userId,
    );
  const rows = listEmployees(userId, input.teamId);
  return rows.find((item) => item.id === id) ?? null;
}

export function deleteEmployee(userId: string, id: string): boolean {
  const info = getDb()
    .prepare("DELETE FROM employees WHERE id = ? AND user_id = ?")
    .run(id, userId);
  return info.changes > 0;
}

function mapSchedule(row: Record<string, unknown>): ScheduleRecord {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    teamId: row.team_id ? String(row.team_id) : null,
    teamName: row.team_name ? String(row.team_name) : null,
    name: String(row.name),
    segment: String(row.segment),
    openingDays: Number(row.opening_days),
    openingHoursPerDay: Number(row.opening_hours_per_day),
    requiredPeoplePerDay: Number(row.required_people_per_day),
    weeklyHourLimit: Number(row.weekly_hour_limit),
    rows: JSON.parse(String(row.rows_json)) as ScheduleRow[],
    analysis: JSON.parse(String(row.analysis_json)) as ScheduleAnalysis,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function listSchedules(userId: string): ScheduleRecord[] {
  const rows = getDb()
    .prepare(`
      SELECT s.*, t.name AS team_name
      FROM schedules s
      LEFT JOIN teams t ON t.id = s.team_id AND t.user_id = s.user_id
      WHERE s.user_id = ?
      ORDER BY s.updated_at DESC
    `)
    .all(userId) as Record<string, unknown>[];
  return rows.map(mapSchedule);
}

export function getSchedule(userId: string, id: string): ScheduleRecord | null {
  const row = getDb()
    .prepare(`
      SELECT s.*, t.name AS team_name
      FROM schedules s
      LEFT JOIN teams t ON t.id = s.team_id AND t.user_id = s.user_id
      WHERE s.id = ? AND s.user_id = ?
    `)
    .get(id, userId) as Record<string, unknown> | undefined;
  return row ? mapSchedule(row) : null;
}

export function createSchedule(
  userId: string,
  input: {
    name: string;
    teamId: string | null;
    segment: string;
    openingDays: number;
    openingHoursPerDay: number;
    requiredPeoplePerDay: number;
    weeklyHourLimit: number;
    rows: ScheduleRow[];
  },
): ScheduleRecord {
  const teamId = input.teamId && getTeam(userId, input.teamId) ? input.teamId : null;
  const analysis = analyzeSchedule(input.rows, {
    openingDays: input.openingDays,
    openingHoursPerDay: input.openingHoursPerDay,
    requiredPeoplePerDay: input.requiredPeoplePerDay,
    weeklyHourLimit: input.weeklyHourLimit,
  });
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  getDb()
    .prepare(`
      INSERT INTO schedules (
        id, user_id, team_id, name, segment,
        opening_days, opening_hours_per_day, required_people_per_day, weekly_hour_limit,
        rows_json, analysis_json, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      id,
      userId,
      teamId,
      input.name,
      input.segment,
      input.openingDays,
      input.openingHoursPerDay,
      input.requiredPeoplePerDay,
      input.weeklyHourLimit,
      JSON.stringify(input.rows),
      JSON.stringify(analysis),
      now,
      now,
    );
  return getSchedule(userId, id)!;
}

export function updateSchedule(
  userId: string,
  id: string,
  input: {
    name: string;
    teamId: string | null;
    segment: string;
    openingDays: number;
    openingHoursPerDay: number;
    requiredPeoplePerDay: number;
    weeklyHourLimit: number;
    rows: ScheduleRow[];
  },
): ScheduleRecord | null {
  if (!getSchedule(userId, id)) return null;
  const teamId = input.teamId && getTeam(userId, input.teamId) ? input.teamId : null;
  const analysis = analyzeSchedule(input.rows, {
    openingDays: input.openingDays,
    openingHoursPerDay: input.openingHoursPerDay,
    requiredPeoplePerDay: input.requiredPeoplePerDay,
    weeklyHourLimit: input.weeklyHourLimit,
  });
  const now = new Date().toISOString();
  getDb()
    .prepare(`
      UPDATE schedules
      SET team_id = ?, name = ?, segment = ?, opening_days = ?, opening_hours_per_day = ?,
          required_people_per_day = ?, weekly_hour_limit = ?, rows_json = ?, analysis_json = ?, updated_at = ?
      WHERE id = ? AND user_id = ?
    `)
    .run(
      teamId,
      input.name,
      input.segment,
      input.openingDays,
      input.openingHoursPerDay,
      input.requiredPeoplePerDay,
      input.weeklyHourLimit,
      JSON.stringify(input.rows),
      JSON.stringify(analysis),
      now,
      id,
      userId,
    );
  return getSchedule(userId, id);
}

export function deleteSchedule(userId: string, id: string): boolean {
  const info = getDb()
    .prepare("DELETE FROM schedules WHERE id = ? AND user_id = ?")
    .run(id, userId);
  return info.changes > 0;
}

export function listTemplates(filter?: { segment?: string; q?: string }): TemplateRecord[] {
  const db = getDb();
  const clauses: string[] = [];
  const params: string[] = [];

  if (filter?.segment && filter.segment !== "todos") {
    clauses.push("segment = ?");
    params.push(filter.segment);
  }
  if (filter?.q && filter.q.trim() !== "") {
    clauses.push("(LOWER(name) LIKE ? OR LOWER(summary) LIKE ? OR LOWER(segment_label) LIKE ?)");
    const like = `%${filter.q.trim().toLowerCase()}%`;
    params.push(like, like, like);
  }

  const where = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
  const rows = db
    .prepare(`SELECT * FROM templates ${where} ORDER BY name ASC`)
    .all(...params) as Record<string, unknown>[];

  return rows.map((row) => ({
    id: String(row.id),
    slug: String(row.slug),
    name: String(row.name),
    segment: String(row.segment),
    segmentLabel: String(row.segment_label),
    summary: String(row.summary),
    openingDays: Number(row.opening_days),
    openingHoursPerDay: Number(row.opening_hours_per_day),
    requiredPeopleAtOnce: Number(row.required_people_at_once),
    currentEmployees: Number(row.current_employees),
    averageMonthlySalary: Number(row.average_monthly_salary),
    weeklyHourLimit: Number(row.weekly_hour_limit),
    recommendedShifts: JSON.parse(String(row.recommended_shifts_json)) as string[],
    tips: JSON.parse(String(row.tips_json)) as string[],
  }));
}

export function getTemplateBySlug(slug: string): TemplateRecord | null {
  const all = listTemplates();
  return all.find((item) => item.slug === slug) ?? null;
}

export function createLead(input: {
  name: string;
  email: string;
  companyName: string;
  phone: string;
  plan: string;
  billingCycle: string;
  teamSize: string;
  message: string;
}): LeadRecord {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  getDb()
    .prepare(`
      INSERT INTO leads (
        id, name, email, company_name, phone, plan, billing_cycle, team_size, message, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'novo', ?)
    `)
    .run(
      id,
      input.name,
      input.email,
      input.companyName,
      input.phone,
      input.plan,
      input.billingCycle,
      input.teamSize,
      input.message,
      now,
    );
  return {
    id,
    ...input,
    status: "novo",
    createdAt: now,
  };
}

export function listLeads(): LeadRecord[] {
  const rows = getDb()
    .prepare("SELECT * FROM leads ORDER BY created_at DESC")
    .all() as Record<string, unknown>[];
  return rows.map((row) => ({
    id: String(row.id),
    name: String(row.name),
    email: String(row.email),
    companyName: String(row.company_name),
    phone: String(row.phone ?? ""),
    plan: String(row.plan),
    billingCycle: String(row.billing_cycle),
    teamSize: String(row.team_size ?? ""),
    message: String(row.message ?? ""),
    status: String(row.status),
    createdAt: String(row.created_at),
  }));
}

export function getDashboardStats(userId: string) {
  const db = getDb();
  const simulations = db
    .prepare("SELECT COUNT(*) AS total FROM simulations WHERE user_id = ?")
    .get(userId) as { total: number };
  const teams = db
    .prepare("SELECT COUNT(*) AS total FROM teams WHERE user_id = ?")
    .get(userId) as { total: number };
  const employees = db
    .prepare("SELECT COUNT(*) AS total FROM employees WHERE user_id = ?")
    .get(userId) as { total: number };
  const schedules = db
    .prepare("SELECT COUNT(*) AS total FROM schedules WHERE user_id = ?")
    .get(userId) as { total: number };
  const leads = db.prepare("SELECT COUNT(*) AS total FROM leads").get() as { total: number };

  return {
    simulations: Number(simulations.total),
    teams: Number(teams.total),
    employees: Number(employees.total),
    schedules: Number(schedules.total),
    leads: Number(leads.total),
  };
}
