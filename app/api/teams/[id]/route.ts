import { NextResponse } from "next/server";
import { jsonError, readJsonBody, requireApiUser } from "@/lib/api";
import { deleteTeam, getTeam, listEmployees, updateTeam } from "@/lib/repositories";
import { validateTeamPayload } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  const { id } = await context.params;
  const team = getTeam(auth.user.id, id);
  if (!team) return jsonError("Equipe não encontrada.", 404);

  const employees = listEmployees(auth.user.id, id);
  return NextResponse.json({ team, employees });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  const { id } = await context.params;
  const raw = await readJsonBody(request);
  const parsed = validateTeamPayload(raw);
  if (!parsed.ok || !parsed.data) {
    return jsonError(parsed.error ?? "Dados da equipe inválidos.", 400);
  }

  const team = updateTeam(auth.user.id, id, parsed.data);
  if (!team) return jsonError("Equipe não encontrada.", 404);
  return NextResponse.json({ team });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  const { id } = await context.params;
  if (!deleteTeam(auth.user.id, id)) {
    return jsonError("Equipe não encontrada.", 404);
  }
  return NextResponse.json({ ok: true });
}
