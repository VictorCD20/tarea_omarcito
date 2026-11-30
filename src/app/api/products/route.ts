import { productSchema } from "@/lib/validators";
import { createProduct, listProducts } from "@/data/repositories/products";
import { jsonData, parseBody, isNextResponse } from "@/lib/api";
import { requireUser, isError, withErrors } from "@/lib/guard";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const user = await requireUser();
  if (isError(user)) return user;
  const search = new URL(req.url).searchParams.get("search") ?? undefined;
  return jsonData(await withErrors(() => listProducts(search)));
}

export async function POST(req: Request) {
  const user = await requireUser();
  if (isError(user)) return user;
  const parsed = await parseBody(req, productSchema);
  if (isNextResponse(parsed)) return parsed;
  return withErrors(() => jsonData(createProduct(parsed), 201));
}
