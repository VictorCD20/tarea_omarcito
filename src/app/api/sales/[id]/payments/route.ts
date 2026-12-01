import { paymentSchema } from "@/lib/validators";
import { addPayment } from "@/data/repositories/payments";
import { getSale } from "@/data/repositories/sales";
import { jsonData, jsonError, parseBody, isNextResponse } from "@/lib/api";
import { requireUser, isError, withErrors } from "@/lib/guard";

export const runtime = "nodejs";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (isError(user)) return user;
  const { id } = await params;
  const sale = getSale(id);
  if (!sale) return jsonError(404, "NOT_FOUND", "Venta no encontrada.");
  return jsonData(sale.payments);
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (isError(user)) return user;
  const { id } = await params;
  const parsed = await parseBody(req, paymentSchema);
  if (isNextResponse(parsed)) return parsed;
  return withErrors(async () => jsonData(await addPayment(id, parsed.amountCents), 201));
}
