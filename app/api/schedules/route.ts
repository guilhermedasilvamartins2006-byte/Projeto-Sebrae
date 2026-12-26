import { NextResponse } from "next/server";
import { jsonError, readJsonBody, requireApiUser } from "@/lib/api";
import { createSchedule, listSchedules } from "@/lib/repositories";
import { validateSchedulePayload } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  const schedules = listSchedules(auth.user.id);
  return NextResponse.json({ schedules });
}

export async function POST(request: Request) {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  const raw = await readJsonBody(request);
  const parsed = validateSchedulePayload(raw);
  if (!parsed.ok || !parsed.data) {
    return jsonError(parsed.error ?? "Dados da escala inválidos.", 400);
  }

  const schedule = createSchedule(auth.user.id, parsed.data);
  return NextResponse.json({ schedule }, { status: 201 });
}
