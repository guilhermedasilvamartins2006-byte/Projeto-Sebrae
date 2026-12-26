import { NextResponse } from "next/server";
import { jsonError, requireApiUser } from "@/lib/api";
import { getSchedule } from "@/lib/repositories";
import { exportScheduleToCsv } from "@/lib/schedule";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function slugFilename(name: string): string {
  const clean = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return clean || "escala-5x2";
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  const { id } = await context.params;
  const schedule = getSchedule(auth.user.id, id);
  if (!schedule) return jsonError("Escala não encontrada.", 404);

  const { searchParams } = new URL(request.url);
  const format = (searchParams.get("format") ?? "json").toLowerCase();
  const baseName = slugFilename(schedule.name);

  if (format === "csv") {
    const csv = exportScheduleToCsv(schedule.name, schedule.rows, schedule.analysis);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${baseName}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  }

  return new NextResponse(JSON.stringify(schedule, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${baseName}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
