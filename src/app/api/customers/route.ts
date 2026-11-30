import { customerSchema } from "@/lib/validators";
import { createCustomer, listCustomers } from "@/data/repositories/customers";
import { jsonData, parseBody, isNextResponse } from "@/lib/api";
import { requireUser, isError, withErrors } from "@/lib/guard";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const user = await requireUser();
  if (isError(user)) return user;
  const search = new URL(req.url).searchParams.get("search") ?? undefined;
  return jsonData(await withErrors(() => listCustomers(search)));
}

export async function POST(req: Request) {
  const user = await requireUser();
  if (isError(user)) return user;
  const parsed = await parseBody(req, customerSchema);
  if (isNextResponse(parsed)) return parsed;
  return withErrors(async () => jsonData(await createCustomer({ ...parsed, email: parsed.email || undefined }), 201));
}
