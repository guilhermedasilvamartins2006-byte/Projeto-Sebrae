import { NextResponse } from "next/server";
import { jsonError, readJsonBody, requireApiUser } from "@/lib/api";
import { deleteSimulation, getSimulation, updateSimulation } from "@/lib/repositories";
import { validateSimulationPayload } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  const { id } = await context.params;
  const simulation = getSimulation(auth.user.id, id);
  if (!simulation) {
    return jsonError("Simulação não encontrada.", 404);
  }
  return NextResponse.json({ simulation });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  const { id } = await context.params;
  const raw = await readJsonBody(request);
  const parsed = validateSimulationPayload(raw, true);
  if (!parsed.ok || !parsed.data) {
    return jsonError(parsed.error ?? "Dados inválidos para atualizar a simulação.", 400, parsed.details);
  }

  const simulation = updateSimulation(auth.user.id, id, parsed.data);
  if (!simulation) {
    return jsonError("Simulação não encontrada.", 404);
  }
  return NextResponse.json({ simulation });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  const { id } = await context.params;
  const deleted = deleteSimulation(auth.user.id, id);
  if (!deleted) {
    return jsonError("Simulação não encontrada.", 404);
  }
  return NextResponse.json({ ok: true });
}
