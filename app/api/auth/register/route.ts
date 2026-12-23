import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { createSession, getCookieOptions, hashPassword } from "@/lib/auth";
import { jsonError, readJsonBody } from "@/lib/api";
import { getDb } from "@/lib/db";
import { validateRegisterInput } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const raw = await readJsonBody(request);
  const parsed = validateRegisterInput(raw);
  if (!parsed.ok || !parsed.data) {
    return jsonError(parsed.error ?? "Dados inválidos.", 400, parsed.details);
  }

  const db = getDb();
  const existing = db
    .prepare("SELECT id FROM users WHERE email = ?")
    .get(parsed.data.email) as { id: string } | undefined;

  if (existing) {
    return jsonError("Já existe uma conta cadastrada com este e-mail.", 409);
  }

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const passwordHash = hashPassword(parsed.data.password);

  db.prepare(`
    INSERT INTO users (id, name, email, password_hash, company_name, role, created_at)
    VALUES (?, ?, ?, ?, ?, 'user', ?)
  `).run(id, parsed.data.name, parsed.data.email, passwordHash, parsed.data.companyName, now);

  const session = createSession(id);
  const response = NextResponse.json(
    {
      user: {
        id,
        name: parsed.data.name,
        email: parsed.data.email,
        companyName: parsed.data.companyName,
        role: "user",
        createdAt: now,
      },
    },
    { status: 201 },
  );
  response.cookies.set(session.token ? getCookieOptions(session.expiresAt).name : "ste_session", session.token, getCookieOptions(session.expiresAt));
  return response;
}
