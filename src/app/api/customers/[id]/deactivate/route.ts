import { deactivateCustomer } from "@/data/repositories/customers";
import { jsonData } from "@/lib/api";
import { requireUser, isError, withErrors } from "@/lib/guard";

export const runtime = "nodejs";

export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (isError(user)) return user;
  const { id } = await ctx.params;
  return withErrors(() => jsonData(deactivateCustomer(id)));
}
