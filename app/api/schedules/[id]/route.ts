import { NextResponse } from "next/server";
import { jsonError, readJsonBody, requireApiUser } from "@/lib/api";
import { deleteSchedule, getSchedule, updateSchedule } from "@/lib/repositories";
import { validateSchedulePayload } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  const { id } = await context.params;
  const schedule = getSchedule(auth.user.id, id);
  if (!schedule) return jsonError("Escala não encontrada.", 404);
  return NextResponse.json({ schedule });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  const { id } = await context.params;
  const raw = await readJsonBody(request);
  const parsed = validateSchedulePayload(raw);
  if (!parsed.ok || !parsed.data) {
    return jsonError(parsed.error ?? "Dados da escala inválidos.", 400);
  }

  const schedule = updateSchedule(auth.user.id, id, parsed.data);
  if (!schedule) return jsonError("Escala não encontrada.", 404);
  return NextResponse.json({ schedule });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  const { id } = await context.params;
  if (!deleteSchedule(auth.user.id, id)) {
    return jsonError("Escala não encontrada.", 404);
  }
  return NextResponse.json({ ok: true });
}
