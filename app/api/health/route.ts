import { NextResponse } from "next/server";
import { checkDbHealth } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const db = checkDbHealth();
    return NextResponse.json({
      status: "ok",
      service: "ste-escalas",
      timestamp: new Date().toISOString(),
      database: {
        ok: db.ok,
        engine: "sqlite",
        tables: db.tables,
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        status: "error",
        error: error instanceof Error ? error.message : "Falha ao verificar banco de dados.",
      },
      { status: 500 },
    );
  }
}
