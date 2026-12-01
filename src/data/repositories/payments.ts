import { getDb } from "@/lib/db";
import { randomUUID } from "node:crypto";
import type { Payment, PaymentEntry } from "@/types/domain";
import { RepoError } from "./customers";

type PaymentRow = {
  id: string;
  sale_id: string;
  kind: "initial" | "installment";
  amount_cents: number;
  created_at: string;
  voided_at: string | null;
  void_reason: string | null;
};

function toPayment(r: PaymentRow): Payment {
  return { id: r.id, saleId: r.sale_id, kind: r.kind, amountCents: r.amount_cents, createdAt: r.created_at, voidedAt: r.voided_at, voidReason: r.void_reason };
}

export function getPayment(id: string): Payment | null {
  const row = getDb().prepare("SELECT * FROM payments WHERE id = ?").get(id) as PaymentRow | undefined;
  return row ? toPayment(row) : null;
}

/** Historial global de pagos (pago inicial + abonos), reciente primero. */
export function listAllPayments(): PaymentEntry[] {
  const rows = getDb()
    .prepare(
      `SELECT p.*, c.name AS customer_name
       FROM payments p
       JOIN sales s ON s.id = p.sale_id
       JOIN customers c ON c.id = s.customer_id
       ORDER BY p.created_at DESC, p.id DESC`
    )
    .all() as (PaymentRow & { customer_name: string })[];
  return rows.map((r) => ({ ...toPayment(r), customerName: r.customer_name }));
}

/**
 * Registra un abono en una venta pendiente. Valida dentro de la transacción:
 * venta existente, no cancelada, importe positivo y <= saldo vigente.
 */
export function addPayment(saleId: string, amountCents: number): Payment {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    const sale = db.prepare("SELECT id, cancelled_at FROM sales WHERE id = ?").get(saleId) as
      | { id: string; cancelled_at: string | null }
      | undefined;
    if (!sale) throw new RepoError("NOT_FOUND", "Venta no encontrada.");
    if (sale.cancelled_at) throw new RepoError("SALE_CANCELLED", "No se pueden registrar abonos en una venta cancelada.");

    const bal = db
      .prepare(
        `SELECT
          (SELECT COALESCE(SUM(si.unit_price_cents * si.quantity), 0) FROM sale_items si WHERE si.sale_id = ?)
          - (SELECT COALESCE(SUM(p.amount_cents), 0) FROM payments p WHERE p.sale_id = ? AND p.voided_at IS NULL) AS balance`
      )
      .get(saleId, saleId) as { balance: number };
    if (bal.balance <= 0) throw new RepoError("EXCEEDS_BALANCE", "La venta ya está liquidada.");
    if (amountCents > bal.balance) {
      throw new RepoError("EXCEEDS_BALANCE", "El abono no puede ser mayor al saldo pendiente.", { amountCents: "Reduce el importe." });
    }

    const id = randomUUID();
    db.prepare("INSERT INTO payments (id, sale_id, kind, amount_cents, created_at) VALUES (?,?,'installment',?,?)").run(
      id,
      saleId,
      amountCents,
      new Date().toISOString()
    );
    db.exec("COMMIT");
    return getPayment(id)!;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

/**
 * Anula un abono conservando el registro. El pago inicial no se anula
 * (delimitación US16 del spec). Recalculo: el saldo se deriva siempre.
 */
export function voidPayment(paymentId: string, reason: string): Payment {
  const db = getDb();
  const row = db.prepare("SELECT p.*, s.cancelled_at AS sale_cancelled FROM payments p JOIN sales s ON s.id = p.sale_id WHERE p.id = ?").get(paymentId) as
    | (PaymentRow & { sale_cancelled: string | null })
    | undefined;
  if (!row) throw new RepoError("NOT_FOUND", "Pago no encontrado.");
  if (row.sale_cancelled) throw new RepoError("SALE_CANCELLED", "La venta está cancelada; sus pagos no se anulan por esta vía.");
  if (row.voided_at) throw new RepoError("ALREADY_VOIDED", "El abono ya estaba anulado.");
  if (row.kind === "initial") throw new RepoError("INITIAL_NOT_VOIDABLE", "El pago inicial no se anula por esta función.");
  db.prepare("UPDATE payments SET voided_at = ?, void_reason = ? WHERE id = ?").run(new Date().toISOString(), reason, paymentId);
  return getPayment(paymentId)!;
}

