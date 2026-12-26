import { NextResponse } from "next/server";
import { jsonError, readJsonBody, requireApiUser } from "@/lib/api";
import { createEmployee, listEmployees } from "@/lib/repositories";
import { validateEmployeePayload } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  const { searchParams } = new URL(request.url);
  const teamId = searchParams.get("teamId") ?? undefined;
  const employees = listEmployees(auth.user.id, teamId);
  return NextResponse.json({ employees });
}

export async function POST(request: Request) {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  const raw = await readJsonBody(request);
  const parsed = validateEmployeePayload(raw);
  if (!parsed.ok || !parsed.data) {
    return jsonError(parsed.error ?? "Dados do colaborador inválidos.", 400);
  }

  const employee = createEmployee(auth.user.id, parsed.data);
  if (!employee) {
    return jsonError("Equipe selecionada não encontrada.", 404);
  }
  return NextResponse.json({ employee }, { status: 201 });
}
