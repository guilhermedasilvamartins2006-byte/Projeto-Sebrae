import { NextResponse } from "next/server";
import { jsonError, readJsonBody } from "@/lib/api";
import { analyzeSchedule, generateSuggested5x2Schedule } from "@/lib/schedule";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const raw = await readJsonBody(request);
  if (!raw || typeof raw !== "object") {
    return jsonError("Corpo da requisição inválido.", 400);
  }

  const body = raw as Record<string, unknown>;
  const rawEmployees = Array.isArray(body.employees) ? body.employees : [];
  if (rawEmployees.length === 0 || rawEmployees.length > 60) {
    return jsonError("Informe entre 1 e 60 colaboradores para gerar a escala 5x2.", 400);
  }

  const employees = rawEmployees.map((item, idx) => {
    const rec = item && typeof item === "object" ? (item as Record<string, unknown>) : {};
    return {
      id: typeof rec.id === "string" ? rec.id : `emp-${idx + 1}`,
      name: typeof rec.name === "string" && rec.name.trim() ? rec.name.trim().slice(0, 100) : `Colaborador ${idx + 1}`,
      role: typeof rec.role === "string" && rec.role.trim() ? rec.role.trim().slice(0, 80) : "Atendimento",
      weeklyHourLimit: typeof rec.weeklyHourLimit === "number" ? Math.max(20, Math.min(44, rec.weeklyHourLimit)) : undefined,
    };
  });

  const openingDays = Math.max(1, Math.min(7, Math.round(Number(body.openingDays ?? 7) || 7)));
  const openingHoursPerDay = Math.max(1, Math.min(24, Number(body.openingHoursPerDay ?? 12) || 12));
  const requiredPeoplePerDay = Math.max(1, Math.min(50, Math.round(Number(body.requiredPeoplePerDay ?? 1) || 1)));
  const weeklyHourLimit = Math.max(20, Math.min(44, Number(body.weeklyHourLimit ?? 42) || 42));
  const primaryShift = typeof body.primaryShift === "string" && body.primaryShift.trim() ? body.primaryShift.trim() : undefined;
  const secondaryShift = typeof body.secondaryShift === "string" && body.secondaryShift.trim() ? body.secondaryShift.trim() : undefined;

  const rows = generateSuggested5x2Schedule({
    employees,
    openingDays,
    openingHoursPerDay,
    requiredPeoplePerDay,
    weeklyHourLimit,
    primaryShift,
    secondaryShift,
  });

  const analysis = analyzeSchedule(rows, {
    openingDays,
    openingHoursPerDay,
    requiredPeoplePerDay,
    weeklyHourLimit,
  });

  return NextResponse.json({ rows, analysis });
}
