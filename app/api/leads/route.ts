import { NextResponse } from "next/server";
import { jsonError, readJsonBody, requireApiUser } from "@/lib/api";
import { createLead, listLeads } from "@/lib/repositories";
import { validateLeadPayload } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  if (auth.user.role !== "admin") {
    return jsonError("Acesso restrito a administradores.", 403);
  }

  const leads = listLeads();
  return NextResponse.json({ leads });
}

export async function POST(request: Request) {
  const raw = await readJsonBody(request);
  const parsed = validateLeadPayload(raw);
  if (!parsed.ok || !parsed.data) {
    return jsonError(parsed.error ?? "Dados do contato inválidos.", 400);
  }

  const lead = createLead(parsed.data);
  return NextResponse.json(
    {
      lead,
      message: "Solicitação registrada com sucesso! Nossa equipe entrará em contato para ativar seu teste grátis de 7 dias.",
    },
    { status: 201 },
  );
}
