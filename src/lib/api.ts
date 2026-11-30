import { NextResponse } from "next/server";
import { ZodSchema } from "zod";

export function jsonError(status: number, code: string, message: string, fields?: Record<string, string>) {
  return NextResponse.json({ error: { code, message, ...(fields ? { fields } : {}) } }, { status });
}

export function jsonData(data: unknown, status = 200) {
  return NextResponse.json({ data }, { status });
}

/** Valida body JSON con Zod; devuelve parsed o NextResponse de error 400. */
export async function parseBody<T>(req: Request, schema: ZodSchema<T>): Promise<T | NextResponse> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return jsonError(400, "BAD_JSON", "El cuerpo de la solicitud no es JSON válido.");
  }
  const result = schema.safeParse(raw);
  if (!result.success) {
    const fields: Record<string, string> = {};
    for (const issue of result.error.issues) {
      const key = issue.path.join(".") || "_";
      if (!fields[key]) fields[key] = issue.message;
    }
    return jsonError(400, "VALIDATION", "Datos inválidos. Revisa los campos.", fields);
  }
  return result.data;
}

export function isNextResponse(v: unknown): v is NextResponse {
  return v instanceof NextResponse;
}
