import { NextResponse } from "next/server";
import { createSession, getCookieOptions, verifyPassword } from "@/lib/auth";
import { jsonError, readJsonBody } from "@/lib/api";
import { getDb } from "@/lib/db";
import { validateLoginInput } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const raw = await readJsonBody(request);
  const parsed = validateLoginInput(raw);
  if (!parsed.ok || !parsed.data) {
    return jsonError(parsed.error ?? "Informe e-mail e senha.", 400);
  }

  const user = getDb()
    .prepare("SELECT id, name, email, password_hash, company_name, role, created_at FROM users WHERE email = ?")
    .get(parsed.data.email) as
    | {
        id: string;
        name: string;
        email: string;
        password_hash: string;
        company_name: string;
        role: string;
        created_at: string;
      }
    | undefined;

  if (!user || !verifyPassword(parsed.data.password, user.password_hash)) {
    return jsonError("E-mail ou senha incorretos.", 401);
  }

  const session = createSession(user.id);
  const response = NextResponse.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      companyName: user.company_name,
      role: user.role === "admin" ? "admin" : "user",
      createdAt: user.created_at,
    },
  });
  const opts = getCookieOptions(session.expiresAt);
  response.cookies.set(opts.name, session.token, opts);
  return response;
}
