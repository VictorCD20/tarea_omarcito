import { getDb } from "@/lib/db";

export type MonthIndicators = {
  month: string;
  ventasCount: number;
  vendidoCents: number;
  cobradoCents: number;
  porCobrarCents: number;
};

export type Debtor = {
  customerId: string;
  name: string;
  phone: string;
  debtCents: number;
  salesCount: number;
};

/**
 * Indicadores por mes (bases del spec):
 * - vendido: total de ventas no canceladas creadas en el mes
 * - cobrado: pagos vigentes recibidos en el mes, de ventas no canceladas
 * - porCobrar: saldo actual de ventas no canceladas originadas en el mes
 */
export function monthIndicators(month: string): MonthIndicators {
  const db = getDb();

  const vendido = db
    .prepare(
      `SELECT COUNT(*) AS n, COALESCE(SUM(
         (SELECT COALESCE(SUM(si.unit_price_cents * si.quantity), 0) FROM sale_items si WHERE si.sale_id = s.id)
       ), 0) AS total
       FROM sales s
       WHERE s.cancelled_at IS NULL AND substr(s.created_at, 1, 7) = ?`
    )
    .get(month) as { n: number; total: number };

  const cobrado = db
    .prepare(
      `SELECT COALESCE(SUM(p.amount_cents), 0) AS total
       FROM payments p
       JOIN sales s ON s.id = p.sale_id
       WHERE p.voided_at IS NULL AND s.cancelled_at IS NULL AND substr(p.created_at, 1, 7) = ?`
    )
    .get(month) as { total: number };

  const porCobrar = db
    .prepare(
      `SELECT COALESCE(SUM(
         (SELECT COALESCE(SUM(si.unit_price_cents * si.quantity), 0) FROM sale_items si WHERE si.sale_id = s.id)
         - (SELECT COALESCE(SUM(p.amount_cents), 0) FROM payments p WHERE p.sale_id = s.id AND p.voided_at IS NULL)
       ), 0) AS total
       FROM sales s
       WHERE s.cancelled_at IS NULL AND substr(s.created_at, 1, 7) = ?`
    )
    .get(month) as { total: number };

  return {
    month,
    ventasCount: vendido.n,
    vendidoCents: vendido.total,
    cobradoCents: cobrado.total,
    porCobrarCents: porCobrar.total,
  };
}

/** Saldo actual acumulado por cliente en todas las ventas vigentes, descendente. */
export function listDebtors(limit = 10): Debtor[] {
  const rows = getDb()
    .prepare(
      `SELECT c.id AS customer_id, c.name, c.phone, COUNT(s.id) AS sales_count,
         SUM(
           (SELECT COALESCE(SUM(si.unit_price_cents * si.quantity), 0) FROM sale_items si WHERE si.sale_id = s.id)
           - (SELECT COALESCE(SUM(p.amount_cents), 0) FROM payments p WHERE p.sale_id = s.id AND p.voided_at IS NULL)
         ) AS debt
       FROM sales s
       JOIN customers c ON c.id = s.customer_id
       WHERE s.cancelled_at IS NULL
       GROUP BY c.id
       HAVING debt > 0
       ORDER BY debt DESC
       LIMIT ?`
    )
    .all(limit) as { customer_id: string; name: string; phone: string; sales_count: number; debt: number }[];

  return rows.map((r) => ({ customerId: r.customer_id, name: r.name, phone: r.phone, salesCount: r.sales_count, debtCents: r.debt }));
}

export function catalogCounts(): { customersActive: number; productsActive: number } {
  const db = getDb();
  const c = db.prepare("SELECT COUNT(*) AS n FROM customers WHERE active = 1").get() as { n: number };
  const p = db.prepare("SELECT COUNT(*) AS n FROM products WHERE active = 1").get() as { n: number };
  return { customersActive: c.n, productsActive: p.n };
}
