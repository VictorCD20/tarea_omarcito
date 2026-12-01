import { reasonSchema } from "@/lib/validators";
import { cancelSale } from "@/data/repositories/sales";
import { jsonData, parseBody, isNextResponse } from "@/lib/api";
import { requireUser, isError, withErrors } from "@/lib/guard";

export const runtime = "nodejs";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (isError(user)) return user;
  const { id } = await params;
  const parsed = await parseBody(req, reasonSchema);
  if (isNextResponse(parsed)) return parsed;
  return withErrors(async () => jsonData(await cancelSale(id, parsed.reason)));
}
