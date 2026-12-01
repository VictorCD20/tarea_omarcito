import { monthIndicators, catalogCounts } from "@/data/repositories/dashboard";
import { jsonData, jsonError } from "@/lib/api";
import { requireUser, isError } from "@/lib/guard";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const user = await requireUser();
  if (isError(user)) return user;
  const month = new URL(req.url).searchParams.get("month") ?? new Date().toLocaleDateString("en-CA", { timeZone: "America/Merida" }).slice(0, 7);
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return jsonError(400, "INVALID_MONTH", "Usa el formato YYYY-MM.");
  return jsonData({ ...monthIndicators(month), ...catalogCounts() });
}
