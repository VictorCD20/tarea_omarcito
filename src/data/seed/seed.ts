/**
 * Seed determinista — DEMO, datos ficticios.
 * Personas, negocio, correos (example.test) y teléfonos son inventados
 * y no destinados a contacto real. IDs y fechas fijos para reproducibilidad.
 *
 * Totales esperados (octubre 2026, ver docs/pruebas-uat.md):
 *   vendido vigente: $3,500.00 | cobrado: $1,600.00 | por cobrar: $1,900.00
 */
import { getDb } from "../../lib/db";
import { runMigrations } from "../../lib/migrate";
import { hashPassword } from "../../lib/passwords";

export function runSeed(): void {
  runMigrations();
  const db = getDb();

  const existing = db.prepare("SELECT COUNT(*) AS n FROM users").get() as { n: number };
  if (existing.n > 0) {
    console.log("Seed: la BD ya tiene datos; no se aplicó (usa db:reset en entorno demo).");
    return;
  }

  const adminPassword = process.env.DEMO_ADMIN_PASSWORD ?? "demo1234";

  db.exec("BEGIN");
  try {
    // --- Usuario admin ficticio ---
    db.prepare(
      "INSERT INTO users (id, name, email, password_hash, role, active, created_at) VALUES (?,?,?,?,?,1,?)"
    ).run(
      "usr-admin-001",
      "Administrador Demo",
      "admin@example.test",
      hashPassword(adminPassword),
      "admin",
      "2026-10-01T08:00:00-06:00"
    );

    // --- 8 clientes ficticios (uno inactivo sin deuda) ---
    const customers: [string, string, string, string | null, number][] = [
      ["cus-001", "María Fernanda Rosas", "9991110001", "maria.rosas@example.test", 1],
      ["cus-002", "José Alberto Pat", "9991110002", null, 1],
      ["cus-003", "Ana Gabriela Cauich", "9991110003", "ana.cauich@example.test", 1],
      ["cus-004", "Luis Fernando May", "9991110004", null, 1],
      ["cus-005", "Carmen del Rosario Pech", "9991110005", "carmen.pech@example.test", 1],
      ["cus-006", "Jorge Luis Tun", "9991110006", null, 1],
      ["cus-007", "Paola Alejandra Chi", "9991110007", "paola.chi@example.test", 1],
      ["cus-008", "Cliente Inactivo Ejemplo", "9991110008", null, 0],
    ];
    const insCustomer = db.prepare(
      "INSERT INTO customers (id, name, phone, email, active, created_at, updated_at) VALUES (?,?,?,?,?,?,?)"
    );
    for (const [id, name, phone, email, active] of customers) {
      insCustomer.run(id, name, phone, email, active, "2026-10-01T08:00:00-06:00", "2026-10-01T08:00:00-06:00");
    }

    // --- 12 productos ficticios (uno inactivo) ---
    const products: [string, string, number, string | null, number][] = [
      ["prd-001", "Playera bordada", 25000, "Playera con bordado artesanal", 1],
      ["prd-002", "Huipil tradicional", 80000, null, 1],
      ["prd-003", "Bolsa de palma", 18000, null, 1],
      ["prd-004", "Hamacas de algodón", 120000, "Hamaca tejida tamaño matrimonial", 1],
      ["prd-005", "Juego de vasos pintados", 32000, null, 1],
      ["prd-006", "Manta artesanal", 45000, null, 1],
      ["prd-007", "Collar de chaquira", 15000, null, 1],
      ["prd-008", "Alebrje mediano", 60000, "Figura de madera pintada a mano", 1],
      ["prd-009", "Camisa de manta", 38000, null, 1],
      ["prd-010", "Rebozo tejido", 52000, null, 1],
      ["prd-011", "Miel de abeja 1L", 20000, null, 1],
      ["prd-012", "Producto descatalogado", 10000, null, 0],
    ];
    const insProduct = db.prepare(
      "INSERT INTO products (id, name, price_cents, description, active, created_at, updated_at) VALUES (?,?,?,?,?,?,?)"
    );
    for (const [id, name, price, desc, active] of products) {
      insProduct.run(id, name, price, desc, active, "2026-10-01T08:00:00-06:00", "2026-10-01T08:00:00-06:00");
    }

    const insSale = db.prepare(
      "INSERT INTO sales (id, customer_id, created_at, cancelled_at, cancellation_reason) VALUES (?,?,?,?,?)"
    );
    const insItem = db.prepare(
      "INSERT INTO sale_items (id, sale_id, product_id, product_name_snapshot, unit_price_cents, quantity) VALUES (?,?,?,?,?,?)"
    );
    const insPayment = db.prepare(
      "INSERT INTO payments (id, sale_id, kind, amount_cents, created_at, voided_at, void_reason) VALUES (?,?,?,?,?,?,?)"
    );

    // Helper local: registra venta con items y pagos
    const sale = (
      id: string, customerId: string, createdAt: string,
      items: [string, string, number, number][], // [productId, snapshotName, unitPrice, qty]
      payments: [string, string, number, string][], // [id, kind, amount, createdAt]
      cancelledAt: string | null = null, cancelReason: string | null = null
    ) => {
      insSale.run(id, customerId, createdAt, cancelledAt, cancelReason);
      items.forEach(([pid, snap, price, qty], i) => insItem.run(`${id}-it${i + 1}`, id, pid, snap, price, qty));
      for (const [payId, kind, amount, payAt] of payments) {
        insPayment.run(payId, id, kind, amount, payAt, null, null);
      }
    };

    // === Casos mínimos del spec (octubre 2026) ===
    // V001: total $1,500 | inicial $500 | abono $300 | saldo $700 | Pendiente — cliente cus-001
    sale("vta-v001", "cus-001", "2026-10-05T10:00:00-06:00",
      [["prd-004", "Hamacas de algodón", 120000, 1], ["prd-007", "Collar de chaquira", 15000, 2]],
      [["pay-v001-i", "initial", 50000, "2026-10-05T10:00:00-06:00"],
       ["pay-v001-a1", "installment", 30000, "2026-10-12T11:00:00-06:00"]]);
    // V002: total $800 | inicial $800 | saldo 0 | Pagada — cus-002
    sale("vta-v002", "cus-002", "2026-10-06T12:00:00-06:00",
      [["prd-002", "Huipil tradicional", 80000, 1]],
      [["pay-v002-i", "initial", 80000, "2026-10-06T12:00:00-06:00"]]);
    // V003: total $1,200 | sin pagos | saldo $1,200 | Pendiente — cus-003 (cliente distinto a V001)
    sale("vta-v003", "cus-003", "2026-10-08T09:00:00-06:00",
      [["prd-001", "Playera bordada", 25000, 4], ["prd-011", "Miel de abeja 1L", 20000, 1]],
      []);
    // V004: total $600 | cancelada | saldo excluido de cobranza — cus-004
    sale("vta-v004", "cus-004", "2026-10-10T13:00:00-06:00",
      [["prd-006", "Manta artesanal", 45000, 1], ["prd-007", "Collar de chaquira", 15000, 1]],
      [],
      "2026-10-11T10:00:00-06:00", "Error de captura en el pedido");

    // === Ventas adicionales para variedad (noviembre 2026) ===
    sale("vta-0005", "cus-001", "2026-11-03T10:00:00-06:00",
      [["prd-010", "Rebozo tejido", 52000, 1]],
      [["pay-0005-i", "initial", 20000, "2026-11-03T10:00:00-06:00"]]);
    sale("vta-0006", "cus-005", "2026-11-05T16:00:00-06:00",
      [["prd-003", "Bolsa de palma", 18000, 2], ["prd-005", "Juego de vasos pintados", 32000, 1]],
      [["pay-0006-i", "initial", 68000, "2026-11-05T16:00:00-06:00"]]);
    sale("vta-0007", "cus-006", "2026-11-10T11:00:00-06:00",
      [["prd-008", "Alebrje mediano", 60000, 1]],
      [["pay-0007-i", "initial", 30000, "2026-11-10T11:00:00-06:00"],
       ["pay-0007-a1", "installment", 15000, "2026-11-18T09:30:00-06:00"]]);
    sale("vta-0008", "cus-007", "2026-11-14T15:00:00-06:00",
      [["prd-009", "Camisa de manta", 38000, 2]],
      []);
    sale("vta-0009", "cus-002", "2026-11-20T12:00:00-06:00",
      [["prd-011", "Miel de abeja 1L", 20000, 3]],
      [["pay-0009-i", "initial", 60000, "2026-11-20T12:00:00-06:00"]]);
    sale("vta-0010", "cus-005", "2026-11-25T10:00:00-06:00",
      [["prd-001", "Playera bordada", 25000, 2]],
      [["pay-0010-i", "initial", 10000, "2026-11-25T10:00:00-06:00"]]);

    db.exec("COMMIT");
    console.log("Seed aplicado: 1 usuario, 8 clientes, 12 productos, 10 ventas (DEMO — datos ficticios).");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}
