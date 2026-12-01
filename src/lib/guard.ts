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

const CONFLICT_CODES = new Set([
  "DUPLICATE_PHONE",
  "HAS_DEBT",
  "INACTIVE_CUSTOMER",
  "INACTIVE_PRODUCT",
  "EXCEEDS_TOTAL",
  "EXCEEDS_BALANCE",
  "SALE_CANCELLED",
  "ALREADY_CANCELLED",
  "ALREADY_VOIDED",
  "INITIAL_NOT_VOIDABLE",
]);

function repoStatus(code: string): number {
  return code === "NOT_FOUND" ? 404 : CONFLICT_CODES.has(code) ? 409 : 400;
}

export function handleRepoError(err: unknown): never {
  if (err instanceof RepoError) {
    throw { __response: jsonError(repoStatus(err.code), err.code, err.message, err.fields) };
  }
  throw err;
}

/** Ejecuta fn convirtiendo RepoError en respuesta HTTP. */
export async function withErrors<T>(fn: () => Promise<T> | T): Promise<T | ReturnType<typeof jsonError>> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof RepoError) {
      return jsonError(repoStatus(err.code), err.code, err.message, err.fields);
    }
    console.error(err);
    return jsonError(500, "INTERNAL", "Error interno del servidor.");
  }
}
