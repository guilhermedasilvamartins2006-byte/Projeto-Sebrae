import { NextResponse } from "next/server";
import { getCurrentUser, type AuthUser } from "@/lib/auth";

export function jsonError(message: string, status: number, details?: string[]) {
  return NextResponse.json(details ? { error: message, details } : { error: message }, { status });
}

export async function readJsonBody(request: Request): Promise<unknown | null> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

export async function requireApiUser(): Promise<
  { user: AuthUser; response?: undefined } | { user?: undefined; response: NextResponse }
> {
  const user = await getCurrentUser();
  if (!user) {
    return { response: jsonError("Autenticação necessária. Faça login para continuar.", 401) };
  }
  return { user };
}
