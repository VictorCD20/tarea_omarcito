import { customerSchema } from "@/lib/validators";
import { getCustomer, updateCustomer } from "@/data/repositories/customers";
import { jsonData, jsonError, parseBody, isNextResponse } from "@/lib/api";
import { requireUser, isError, withErrors } from "@/lib/guard";

export const runtime = "nodejs";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (isError(user)) return user;
  const { id } = await ctx.params;
  const customer = getCustomer(id);
  if (!customer) return jsonError(404, "NOT_FOUND", "Cliente no encontrado.");
  return jsonData(customer);
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (isError(user)) return user;
  const { id } = await ctx.params;
  const parsed = await parseBody(req, customerSchema);
  if (isNextResponse(parsed)) return parsed;
  return withErrors(() => jsonData(updateCustomer(id, { ...parsed, email: parsed.email || undefined })));
}
