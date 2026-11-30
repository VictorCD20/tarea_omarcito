import { z } from "zod";
import { getDb } from "@/lib/db";
import { verifyPassword } from "@/lib/passwords";
import { createSessionToken, sessionCookieOptions } from "@/lib/session";
import { jsonData, jsonError, parseBody, isNextResponse } from "@/lib/api";

export const runtime = "nodejs";

const loginSchema = z.object({
  email: z.string().trim().min(1, "El correo es obligatorio.").email("Correo inválido."),
  password: z.string().min(1, "La contraseña es obligatoria."),
});

// Control básico de intentos en memoria (demo académica)
const attempts = new Map<string, { count: number; resetAt: number }>();
const WINDOW_MS = 5 * 60 * 1000;
const MAX_ATTEMPTS = 10;

function throttled(email: string): boolean {
  const now = Date.now();
  const entry = attempts.get(email);
  if (!entry || entry.resetAt < now) {
    attempts.set(email, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > MAX_ATTEMPTS;
}

export async function POST(req: Request) {
  const parsed = await parseBody(req, loginSchema);
  if (isNextResponse(parsed)) return parsed;

  const email = parsed.email.toLowerCase();
  if (throttled(email)) {
    return jsonError(429, "TOO_MANY_ATTEMPTS", "Demasiados intentos. Espera unos minutos.");
  }

  const row = getDb()
    .prepare("SELECT id, password_hash, active FROM users WHERE email = ?")
    .get(email) as { id: string; password_hash: string; active: number } | undefined;

  const valid = row && row.active === 1 && verifyPassword(parsed.password, row.password_hash);
  if (!valid) {
    return jsonError(401, "INVALID_CREDENTIALS", "Correo o contraseña incorrectos.");
  }

  const token = createSessionToken(row.id);
  const res = jsonData({ id: row.id });
  const opts = sessionCookieOptions();
  res.cookies.set(opts.name, token, opts);
  return res;
}
