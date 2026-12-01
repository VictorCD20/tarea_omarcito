import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// BD temporal: DATABASE_PATH debe fijarse ANTES de importar los módulos que abren la conexión.
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "omarcito-test-"));
process.env.DATABASE_PATH = path.join(tmp, "test.db");

const { getDb, closeDb } = await import("../src/lib/db.ts");
const sales = await import("../src/data/repositories/sales.ts");
const payments = await import("../src/data/repositories/payments.ts");
const dash = await import("../src/data/repositories/dashboard.ts");
const customers = await import("../src/data/repositories/customers.ts");
const { RepoError } = customers;

function expectRepoError(fn: () => unknown, code: string) {
  try {
    fn();
  } catch (err) {
    assert.ok(err instanceof RepoError, `se esperaba RepoError ${code}, llegó ${err}`);
    assert.equal((err as InstanceType<typeof RepoError>).code, code);
    return;
  }
  assert.fail(`se esperaba RepoError ${code} y no hubo error`);
}

before(() => {
  getDb(); // auto-init: migraciones + seed determinista sobre la BD temporal
});

after(() => {
  closeDb();
  fs.rmSync(tmp, { recursive: true, force: true });
});

// ---------- Dataset semilla ----------

test("seed: catálogo determinista cargado", () => {
  const db = getDb();
  const counts = db
    .prepare(
      `SELECT
        (SELECT COUNT(*) FROM customers) AS customers,
        (SELECT COUNT(*) FROM customers WHERE active=1) AS customersActive,
        (SELECT COUNT(*) FROM products) AS products,
        (SELECT COUNT(*) FROM products WHERE active=1) AS productsActive,
        (SELECT COUNT(*) FROM sales) AS sales`
    )
    .get() as Record<string, number>;
  assert.deepEqual({ ...counts }, { customers: 8, customersActive: 7, products: 12, productsActive: 11, sales: 10 });
});

test("dashboard: totales de referencia octubre = 3500/1600/1900", () => {
  const i = dash.monthIndicators("2026-10");
  assert.equal(i.vendidoCents, 350000);
  assert.equal(i.cobradoCents, 160000);
  assert.equal(i.porCobrarCents, 190000);
});

test("dashboard: deudores con saldo positivo en orden descendente", () => {
  const d = dash.listDebtors();
  assert.ok(d.length > 0);
  assert.ok(d.every((x) => x.debtCents > 0));
  for (let k = 1; k < d.length; k++) assert.ok(d[k - 1].debtCents >= d[k].debtCents);
});

// ---------- Ventas ----------

test("venta: total y saldo calculados en servidor (precios desde BD)", () => {
  const db = getDb();
  const prods = db.prepare("SELECT id, price_cents FROM products WHERE active=1 ORDER BY id LIMIT 2").all() as {
    id: string;
    price_cents: number;
  }[];
  const cust = db.prepare("SELECT id FROM customers WHERE active=1 LIMIT 1").get() as { id: string };
  const esperado = prods[0].price_cents * 2 + prods[1].price_cents * 1;

  const sale = sales.createSale({
    customerId: cust.id,
    items: [
      { productId: prods[0].id, quantity: 2 },
      { productId: prods[1].id, quantity: 1 },
    ],
    initialPaymentCents: 50000,
  });
  assert.equal(sale.totalCents, esperado);
  assert.equal(sale.paidCents, 50000);
  assert.equal(sale.balanceCents, esperado - 50000);
  assert.equal(sale.status, "PENDIENTE");
  assert.equal(sale.items.length, 2);
  // Precio histórico guardado como snapshot
  assert.equal(sale.items[0].unitPriceCents, prods[0].price_cents);
});

test("venta: rechaza cliente inactivo y pago inicial mayor al total", () => {
  const db = getDb();
  const inactivo = db.prepare("SELECT id FROM customers WHERE active=0 LIMIT 1").get() as { id: string };
  const prod = db.prepare("SELECT id, price_cents FROM products WHERE active=1 LIMIT 1").get() as {
    id: string;
    price_cents: number;
  };
  expectRepoError(
    () => sales.createSale({ customerId: inactivo.id, items: [{ productId: prod.id, quantity: 1 }], initialPaymentCents: 0 }),
    "INACTIVE_CUSTOMER"
  );
  const activo = db.prepare("SELECT id FROM customers WHERE active=1 LIMIT 1").get() as { id: string };
  expectRepoError(
    () =>
      sales.createSale({ customerId: activo.id, items: [{ productId: prod.id, quantity: 1 }], initialPaymentCents: prod.price_cents + 100 }),
    "EXCEEDS_TOTAL"
  );
});

test("abono: registra, rechaza exceso de saldo y anula con recalculo", () => {
  const db = getDb();
  const prod = db.prepare("SELECT id, price_cents FROM products WHERE active=1 LIMIT 1").get() as {
    id: string;
    price_cents: number;
  };
  const cust = db.prepare("SELECT id FROM customers WHERE active=1 LIMIT 1").get() as { id: string };
  const sale = sales.createSale({ customerId: cust.id, items: [{ productId: prod.id, quantity: 1 }], initialPaymentCents: 0 });
  const montoAbono = Math.floor(sale.totalCents / 2);

  // Abono válido
  const abono = payments.addPayment(sale.id, montoAbono);
  assert.equal(abono.kind, "installment");
  let detalle = sales.getSale(sale.id)!;
  assert.equal(detalle.paidCents, montoAbono);
  assert.equal(detalle.balanceCents, sale.totalCents - montoAbono);

  // Excedente → EXCEEDS_BALANCE
  expectRepoError(() => payments.addPayment(sale.id, sale.totalCents), "EXCEEDS_BALANCE");

  // Anular el abono → saldo se recalcula
  payments.voidPayment(abono.id, "Error de captura");
  detalle = sales.getSale(sale.id)!;
  assert.equal(detalle.paidCents, 0);
  assert.equal(detalle.balanceCents, sale.totalCents);

  // Doble anulación → ALREADY_VOIDED
  expectRepoError(() => payments.voidPayment(abono.id, "otra vez"), "ALREADY_VOIDED");
});

test("pago inicial no es anulable", () => {
  const db = getDb();
  const prod = db.prepare("SELECT id FROM products WHERE active=1 LIMIT 1").get() as { id: string };
  const cust = db.prepare("SELECT id FROM customers WHERE active=1 LIMIT 1").get() as { id: string };
  const sale = sales.createSale({ customerId: cust.id, items: [{ productId: prod.id, quantity: 1 }], initialPaymentCents: 1 });
  const inicial = sale.payments.find((p) => p.kind === "initial")!;
  expectRepoError(() => payments.voidPayment(inicial.id, "prueba"), "INITIAL_NOT_VOIDABLE");
});

test("cancelar venta: conserva historial, bloquea abonos y doble cancelación", () => {
  const db = getDb();
  const prod = db.prepare("SELECT id FROM products WHERE active=1 LIMIT 1").get() as { id: string };
  const cust = db.prepare("SELECT id FROM customers WHERE active=1 LIMIT 1").get() as { id: string };
  const sale = sales.createSale({ customerId: cust.id, items: [{ productId: prod.id, quantity: 2 }], initialPaymentCents: 1 });

  const cancelada = sales.cancelSale(sale.id, "Pedido duplicado");
  assert.equal(cancelada.status, "CANCELADA");
  assert.ok(cancelada.cancelledAt);

  // Pagos conservados, saldo fuera de cobranza
  const detalle = sales.getSale(sale.id)!;
  assert.equal(detalle.payments.length, 1);
  assert.equal(detalle.status, "CANCELADA");

  expectRepoError(() => payments.addPayment(sale.id, 10000), "SALE_CANCELLED");
  expectRepoError(() => sales.cancelSale(sale.id, "otra"), "ALREADY_CANCELLED");
});

// ---------- Reglas de clientes/productos ----------

test("cliente con deuda vigente no se puede desactivar", () => {
  const deudor = dash.listDebtors()[0];
  expectRepoError(() => customers.deactivateCustomer(deudor.customerId), "HAS_DEBT");
});
