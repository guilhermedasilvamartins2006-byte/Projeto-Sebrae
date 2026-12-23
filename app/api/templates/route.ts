import { NextResponse } from "next/server";
import { listTemplates } from "@/lib/repositories";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const segment = searchParams.get("segment") ?? undefined;
  const q = searchParams.get("q") ?? undefined;

  const templates = listTemplates({ segment, q });
  return NextResponse.json({ templates });
}
