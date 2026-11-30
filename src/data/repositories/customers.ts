import { getDb } from "@/lib/db";
import { randomUUID } from "node:crypto";
import type { Customer } from "@/types/domain";

type Row = { id: string; name: string; phone: string; email: string | null; active: number; created_at: string; updated_at: string };

function toCustomer(r: Row): Customer {
  return { id: r.id, name: r.name, phone: r.phone, email: r.email, active: r.active === 1, createdAt: r.created_at, updatedAt: r.updated_at };
}

export class RepoError extends Error {
  constructor(public code: string, message: string, public fields?: Record<string, string>) {
    super(message);
  }
}

export function listCustomers(search?: string): Customer[] {
  const db = getDb();
  const rows = search
    ? db.prepare("SELECT * FROM customers WHERE name LIKE ? OR phone LIKE ? ORDER BY name").all(`%${search}%`, `%${search}%`)
    : db.prepare("SELECT * FROM customers ORDER BY name").all();
  return (rows as Row[]).map(toCustomer);
}

export function getCustomer(id: string): Customer | null {
  const row = getDb().prepare("SELECT * FROM customers WHERE id = ?").get(id) as Row | undefined;
  return row ? toCustomer(row) : null;
}

function assertUniquePhone(phone: string, excludeId?: string) {
  const row = excludeId
    ? getDb().prepare("SELECT id FROM customers WHERE phone = ? AND id != ?").get(phone, excludeId)
    : getDb().prepare("SELECT id FROM customers WHERE phone = ?").get(phone);
  if (row) throw new RepoError("DUPLICATE_PHONE", "Ya existe un cliente con ese teléfono.", { phone: "Teléfono ya registrado." });
}

export function createCustomer(input: { name: string; phone: string; email?: string }): Customer {
  assertUniquePhone(input.phone);
  const now = new Date().toISOString();
  const id = randomUUID();
  getDb()
    .prepare("INSERT INTO customers (id, name, phone, email, active, created_at, updated_at) VALUES (?,?,?,?,1,?,?)")
    .run(id, input.name, input.phone, input.email || null, now, now);
  return getCustomer(id)!;
}

export function updateCustomer(id: string, input: { name: string; phone: string; email?: string }): Customer {
  if (!getCustomer(id)) throw new RepoError("NOT_FOUND", "Cliente no encontrado.");
  assertUniquePhone(input.phone, id);
  getDb()
    .prepare("UPDATE customers SET name = ?, phone = ?, email = ?, updated_at = ? WHERE id = ?")
    .run(input.name, input.phone, input.email || null, new Date().toISOString(), id);
  return getCustomer(id)!;
}

export function customerDebtCents(id: string): number {
  const row = getDb()
    .prepare(
      `SELECT COALESCE(SUM(
        (SELECT COALESCE(SUM(si.unit_price_cents*si.quantity),0) FROM sale_items si WHERE si.sale_id = s.id)
        - (SELECT COALESCE(SUM(p.amount_cents),0) FROM payments p WHERE p.sale_id = s.id AND p.voided_at IS NULL)
      ),0) AS debt
       FROM sales s WHERE s.customer_id = ? AND s.cancelled_at IS NULL`
    )
    .get(id) as { debt: number };
  return row.debt;
}

export function deactivateCustomer(id: string): Customer {
  const c = getCustomer(id);
  if (!c) throw new RepoError("NOT_FOUND", "Cliente no encontrado.");
  const debt = customerDebtCents(id);
  if (debt > 0) {
    throw new RepoError("HAS_DEBT", "No se puede desactivar: el cliente tiene saldo pendiente.", undefined);
  }
  getDb().prepare("UPDATE customers SET active = 0, updated_at = ? WHERE id = ?").run(new Date().toISOString(), id);
  return getCustomer(id)!;
}
