import { NextResponse } from "next/server";
import { jsonError, readJsonBody, requireApiUser } from "@/lib/api";
import { createTeam, listTeams } from "@/lib/repositories";
import { validateTeamPayload } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  const teams = listTeams(auth.user.id);
  return NextResponse.json({ teams });
}

export async function POST(request: Request) {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  const raw = await readJsonBody(request);
  const parsed = validateTeamPayload(raw);
  if (!parsed.ok || !parsed.data) {
    return jsonError(parsed.error ?? "Dados da equipe inválidos.", 400);
  }

  const team = createTeam(auth.user.id, parsed.data);
  return NextResponse.json({ team }, { status: 201 });
}
