import { getCustomer, customerDebtCents } from "@/data/repositories/customers";
import { listSales } from "@/data/repositories/sales";
import { jsonData, jsonError } from "@/lib/api";
import { requireUser, isError } from "@/lib/guard";

export const runtime = "nodejs";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (isError(user)) return user;
  const { id } = await ctx.params;
  const customer = getCustomer(id);
  if (!customer) return jsonError(404, "NOT_FOUND", "Cliente no encontrado.");
  return jsonData({ customer, sales: listSales({ customerId: id }), debtCents: customerDebtCents(id) });
}
