import { listDebtors } from "@/data/repositories/dashboard";
import { jsonData } from "@/lib/api";
import { requireUser, isError } from "@/lib/guard";

export const runtime = "nodejs";

export async function GET() {
  const user = await requireUser();
  if (isError(user)) return user;
  return jsonData(listDebtors());
}
