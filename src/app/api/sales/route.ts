import { createSaleSchema } from "@/lib/validators";
import { createSale, listSales } from "@/data/repositories/sales";
import { jsonData, jsonError, parseBody, isNextResponse } from "@/lib/api";
import { requireUser, isError, withErrors } from "@/lib/guard";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const user = await requireUser();
  if (isError(user)) return user;
  const sp = new URL(req.url).searchParams;
  const status = sp.get("status") ?? undefined;
  if (status && !["pendiente", "pagada", "cancelada"].includes(status.toLowerCase())) {
    return jsonError(400, "VALIDATION", "Estado inválido.", { status: "Usa pendiente, pagada o cancelada." });
  }
  const customerId = sp.get("customerId") ?? undefined;
  return jsonData(await withErrors(() => listSales({ status, customerId })));
}

export async function POST(req: Request) {
  const user = await requireUser();
  if (isError(user)) return user;
  const parsed = await parseBody(req, createSaleSchema);
  if (isNextResponse(parsed)) return parsed;
  return withErrors(async () => jsonData(await createSale(parsed), 201));
}
