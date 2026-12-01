import { getSale } from "@/data/repositories/sales";
import { saleReceiptPdf } from "@/lib/pdf";
import { jsonError } from "@/lib/api";
import { requireUser, isError } from "@/lib/guard";

export const runtime = "nodejs";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (isError(user)) return user;
  const { id } = await params;
  const sale = getSale(id);
  if (!sale) return jsonError(404, "NOT_FOUND", "Venta no encontrada.");
  const pdf = await saleReceiptPdf(sale);
  return new Response(Buffer.from(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="venta-${id.replace(/[^a-zA-Z0-9-]/g, "")}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
