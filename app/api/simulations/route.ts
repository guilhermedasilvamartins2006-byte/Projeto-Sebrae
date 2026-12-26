import { NextResponse } from "next/server";
import { jsonError, readJsonBody, requireApiUser } from "@/lib/api";
import { createSimulation, listSimulations } from "@/lib/repositories";
import { validateSimulationPayload } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  const simulations = listSimulations(auth.user.id);
  return NextResponse.json({ simulations });
}

export async function POST(request: Request) {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  const raw = await readJsonBody(request);
  const parsed = validateSimulationPayload(raw);
  if (!parsed.ok || !parsed.data) {
    return jsonError(parsed.error ?? "Dados da simulação inválidos.", 400, parsed.details);
  }

  const simulation = createSimulation(auth.user.id, parsed.data);
  return NextResponse.json({ simulation }, { status: 201 });
}
