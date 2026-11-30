import { getSessionUser } from "./session";
import { jsonError } from "./api";
import { RepoError } from "@/data/repositories/customers";
import type { User } from "@/types/domain";

export async function requireUser(): Promise<User | ReturnType<typeof jsonError>> {
  const user = await getSessionUser();
  if (!user) return jsonError(401, "NO_SESSION", "Sin sesión activa.");
  return user;
}

export function isError(v: unknown): v is ReturnType<typeof jsonError> {
  return v != null && typeof v === "object" && "status" in (v as object);
}

export function handleRepoError(err: unknown): never {
  if (err instanceof RepoError) {
    const status = err.code === "NOT_FOUND" ? 404 : err.code === "DUPLICATE_PHONE" || err.code === "HAS_DEBT" ? 409 : 400;
    throw { __response: jsonError(status, err.code, err.message, err.fields) };
  }
  throw err;
}

/** Ejecuta fn convirtiendo RepoError en respuesta HTTP. */
export async function withErrors<T>(fn: () => Promise<T> | T): Promise<T | ReturnType<typeof jsonError>> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof RepoError) {
      const status = err.code === "NOT_FOUND" ? 404 : err.code === "DUPLICATE_PHONE" || err.code === "HAS_DEBT" ? 409 : 400;
      return jsonError(status, err.code, err.message, err.fields);
    }
    console.error(err);
    return jsonError(500, "INTERNAL", "Error interno del servidor.");
  }
}
