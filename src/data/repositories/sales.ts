import { getDb } from "@/lib/db";
import { randomUUID } from "node:crypto";
import type { Sale, SaleItem, Payment, SaleStatus, SaleSummary, SaleDetail } from "@/types/domain";
import { RepoError } from "./customers";

type SaleRow = {
  id: string;
  customer_id: string;
  created_at: string;
  cancelled_at: string | null;
  cancellation_reason: string | null;
  customer_name: string;
  items_count: number;
  total: number;
  paid: number;
};

const TOTAL_SQL = `(SELECT COALESCE(SUM(si.unit_price_cents * si.quantity), 0) FROM sale_items si WHERE si.sale_id = s.id)`;
const PAID_SQL = `(SELECT COALESCE(SUM(p.amount_cents), 0) FROM payments p WHERE p.sale_id = s.id AND p.voided_at IS NULL)`;
const ITEMS_COUNT_SQL = `(SELECT COUNT(*) FROM sale_items si WHERE si.sale_id = s.id)`;

function deriveStatus(cancelledAt: string | null, total: number, paid: number): SaleStatus {
  if (cancelledAt) return "CANCELADA";
  return total - paid <= 0 ? "PAGADA" : "PENDIENTE";
}

function toSummary(r: SaleRow): SaleSummary {
  return {
    id: r.id,
    customerId: r.customer_id,
    createdAt: r.created_at,
    cancelledAt: r.cancelled_at,
    cancellationReason: r.cancellation_reason,
    customerName: r.customer_name,
    itemsCount: r.items_count,
    totalCents: r.total,
    paidCents: r.paid,
    balanceCents: r.cancelled_at ? 0 : r.total - r.paid,
    status: deriveStatus(r.cancelled_at, r.total, r.paid),
  };
}

const SALE_SELECT = `
  SELECT s.*, c.name AS customer_name,
    ${ITEMS_COUNT_SQL} AS items_count,
    ${TOTAL_SQL} AS total,
    ${PAID_SQL} AS paid
  FROM sales s JOIN customers c ON c.id = s.customer_id`;

export function listSales(filter?: { status?: string; customerId?: string }): SaleSummary[] {
  const rows = getDb()
    .prepare(`${SALE_SELECT} ${filter?.customerId ? "WHERE s.customer_id = ?" : ""} ORDER BY s.created_at DESC, s.id DESC`)
    .all(...(filter?.customerId ? [filter.customerId] : [])) as SaleRow[];
  const sales = rows.map(toSummary);
  const status = filter?.status?.toUpperCase();
  return status ? sales.filter((s) => s.status === status) : sales;
}

export function getSale(id: string): SaleDetail | null {
  const row = getDb().prepare(`${SALE_SELECT} WHERE s.id = ?`).get(id) as SaleRow | undefined;
  if (!row) return null;
  const db = getDb();
  const items = db
    .prepare("SELECT * FROM sale_items WHERE sale_id = ? ORDER BY rowid")
    .all(id) as {
    id: string; sale_id: string; product_id: string; product_name_snapshot: string; unit_price_cents: number; quantity: number;
  }[];
  const payments = db
    .prepare("SELECT * FROM payments WHERE sale_id = ? ORDER BY created_at, id")
    .all(id) as {
    id: string; sale_id: string; kind: "initial" | "installment"; amount_cents: number; created_at: string; voided_at: string | null; void_reason: string | null;
  }[];
  return {
    ...toSummary(row),
    items: items.map((i): SaleItem => ({
      id: i.id, saleId: i.sale_id, productId: i.product_id,
      productNameSnapshot: i.product_name_snapshot, unitPriceCents: i.unit_price_cents, quantity: i.quantity,
    })),
    payments: payments.map((p): Payment => ({
      id: p.id, saleId: p.sale_id, kind: p.kind, amountCents: p.amount_cents,
      createdAt: p.created_at, voidedAt: p.voided_at, voidReason: p.void_reason,
    })),
  };
}

export function createSale(input: {
  customerId: string;
  items: { productId: string; quantity: number }[];
  initialPaymentCents: number;
}): SaleDetail {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    const customer = db.prepare("SELECT id, active FROM customers WHERE id = ?").get(input.customerId) as
      | { id: string; active: number }
      | undefined;
    if (!customer) throw new RepoError("NOT_FOUND", "Cliente no encontrado.", { customerId: "Cliente inexistente." });
    if (customer.active !== 1) {
      throw new RepoError("INACTIVE_CUSTOMER", "El cliente está inactivo y no puede registrar ventas.", { customerId: "Cliente inactivo." });
    }

    // Precios siempre desde BD; se fusionan renglones del mismo producto.
    const byProduct = new Map<string, number>();
    for (const it of input.items) byProduct.set(it.productId, (byProduct.get(it.productId) ?? 0) + it.quantity);
    const lines: { productId: string; name: string; priceCents: number; quantity: number }[] = [];
    for (const [productId, quantity] of byProduct) {
      const p = db.prepare("SELECT name, price_cents, active FROM products WHERE id = ?").get(productId) as
        | { name: string; price_cents: number; active: number }
        | undefined;
      if (!p) throw new RepoError("NOT_FOUND", "Producto no encontrado.", { items: "Hay un producto inexistente en la lista." });
      if (p.active !== 1) {
        throw new RepoError("INACTIVE_PRODUCT", `El producto "${p.name}" está inactivo y no se puede vender.`, { items: `Quita "${p.name}" de la venta.` });
      }
      lines.push({ productId, name: p.name, priceCents: p.price_cents, quantity });
    }

    const total = lines.reduce((acc, l) => acc + l.priceCents * l.quantity, 0);
    if (input.initialPaymentCents > total) {
      throw new RepoError("EXCEEDS_TOTAL", "El pago inicial no puede ser mayor al total de la venta.", {
        initialPaymentCents: "Reduce el pago inicial.",
      });
    }

    const saleId = randomUUID();
    const now = new Date().toISOString();
    db.prepare("INSERT INTO sales (id, customer_id, created_at) VALUES (?,?,?)").run(saleId, input.customerId, now);
    const insItem = db.prepare(
      "INSERT INTO sale_items (id, sale_id, product_id, product_name_snapshot, unit_price_cents, quantity) VALUES (?,?,?,?,?,?)"
    );
    for (const l of lines) insItem.run(randomUUID(), saleId, l.productId, l.name, l.priceCents, l.quantity);
    if (input.initialPaymentCents > 0) {
      db.prepare("INSERT INTO payments (id, sale_id, kind, amount_cents, created_at) VALUES (?,?,'initial',?,?)").run(
        randomUUID(),
        saleId,
        input.initialPaymentCents,
        now
      );
    }
    db.exec("COMMIT");
    return getSale(saleId)!;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function cancelSale(id: string, reason: string): SaleDetail {
  const db = getDb();
  const row = db.prepare("SELECT id, cancelled_at FROM sales WHERE id = ?").get(id) as
    | { id: string; cancelled_at: string | null }
    | undefined;
  if (!row) throw new RepoError("NOT_FOUND", "Venta no encontrada.");
  if (row.cancelled_at) throw new RepoError("ALREADY_CANCELLED", "La venta ya estaba cancelada.");
  db.prepare("UPDATE sales SET cancelled_at = ?, cancellation_reason = ? WHERE id = ?").run(new Date().toISOString(), reason, id);
  return getSale(id)!;
}
