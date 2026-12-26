import { NextResponse } from "next/server";
import { jsonError, readJsonBody, requireApiUser } from "@/lib/api";
import { deleteEmployee, updateEmployee } from "@/lib/repositories";
import { validateEmployeePayload } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  const { id } = await context.params;
  const raw = await readJsonBody(request);
  const parsed = validateEmployeePayload(raw);
  if (!parsed.ok || !parsed.data) {
    return jsonError(parsed.error ?? "Dados do colaborador inválidos.", 400);
  }

  const employee = updateEmployee(auth.user.id, id, parsed.data);
  if (!employee) return jsonError("Colaborador ou equipe não encontrada.", 404);
  return NextResponse.json({ employee });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  const { id } = await context.params;
  if (!deleteEmployee(auth.user.id, id)) {
    return jsonError("Colaborador não encontrado.", 404);
  }
  return NextResponse.json({ ok: true });
}
