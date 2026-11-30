import { productSchema } from "@/lib/validators";
import { getProduct, updateProduct } from "@/data/repositories/products";
import { jsonData, jsonError, parseBody, isNextResponse } from "@/lib/api";
import { requireUser, isError, withErrors } from "@/lib/guard";

export const runtime = "nodejs";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (isError(user)) return user;
  const { id } = await ctx.params;
  const product = getProduct(id);
  if (!product) return jsonError(404, "NOT_FOUND", "Producto no encontrado.");
  return jsonData(product);
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (isError(user)) return user;
  const { id } = await ctx.params;
  const parsed = await parseBody(req, productSchema);
  if (isNextResponse(parsed)) return parsed;
  return withErrors(() => jsonData(updateProduct(id, parsed)));
}
