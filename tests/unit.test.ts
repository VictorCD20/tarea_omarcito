import { test } from "node:test";
import assert from "node:assert/strict";

const { formatMXN, mxnToCents } = await import("../src/lib/money.ts");
const { phoneSchema, customerSchema, createSaleSchema, paymentSchema, reasonSchema } = await import("../src/lib/validators.ts");

// ---------- money ----------

test("formatMXN formatea centavos a moneda MXN", () => {
  assert.equal(formatMXN(130000), "$1,300.00");
  assert.equal(formatMXN(50), "$0.50");
  assert.equal(formatMXN(0), "$0.00");
});

test("mxnToCents parsea montos válidos y rechaza inválidos", () => {
  assert.equal(mxnToCents("500"), 50000);
  assert.equal(mxnToCents("$1,300.50"), 130050);
  assert.equal(mxnToCents(" 25.99 "), 2599);
  assert.equal(mxnToCents("abc"), null);
  assert.equal(mxnToCents("0"), null);
  assert.equal(mxnToCents("-10"), null);
});

// ---------- validadores ----------

test("phoneSchema: 10 dígitos, normaliza formato y +52", () => {
  assert.equal(phoneSchema.parse("9991110001"), "9991110001");
  assert.equal(phoneSchema.parse("999 111 0001"), "9991110001");
  assert.equal(phoneSchema.parse("+52 999 111 0001"), "9991110001");
  assert.equal(phoneSchema.parse("(999) 111-0001"), "9991110001");
  assert.ok(!phoneSchema.safeParse("123").success);
  assert.ok(!phoneSchema.safeParse("999111000").success); // 9 dígitos
});

test("customerSchema: nombre obligatorio, correo opcional válido", () => {
  assert.ok(customerSchema.safeParse({ name: "Ana", phone: "9991110001" }).success);
  assert.ok(customerSchema.safeParse({ name: "Ana", phone: "9991110001", email: "ana@example.test" }).success);
  assert.ok(customerSchema.safeParse({ name: "Ana", phone: "9991110001", email: "" }).success);
  assert.ok(!customerSchema.safeParse({ name: "", phone: "9991110001" }).success);
  assert.ok(!customerSchema.safeParse({ name: "Ana", phone: "9991110001", email: "no-es-correo" }).success);
});

test("createSaleSchema: requiere cliente, al menos un item, cantidades válidas", () => {
  const ok = { customerId: "cus-001", items: [{ productId: "pro-001", quantity: 2 }], initialPaymentCents: 0 };
  assert.ok(createSaleSchema.safeParse(ok).success);
  assert.ok(!createSaleSchema.safeParse({ ...ok, items: [] }).success);
  assert.ok(!createSaleSchema.safeParse({ ...ok, items: [{ productId: "pro-001", quantity: 0 }] }).success);
  assert.ok(!createSaleSchema.safeParse({ ...ok, items: [{ productId: "pro-001", quantity: 1.5 }] }).success);
  assert.ok(!createSaleSchema.safeParse({ ...ok, initialPaymentCents: -1 }).success);
});

test("paymentSchema: abono entero positivo en centavos", () => {
  assert.ok(paymentSchema.safeParse({ amountCents: 30000 }).success);
  assert.ok(!paymentSchema.safeParse({ amountCents: 0 }).success);
  assert.ok(!paymentSchema.safeParse({ amountCents: -500 }).success);
  assert.ok(!paymentSchema.safeParse({ amountCents: 10.5 }).success);
});

test("reasonSchema: motivo obligatorio mínimo 3 caracteres", () => {
  assert.ok(reasonSchema.safeParse({ reason: "Error de captura" }).success);
  assert.ok(!reasonSchema.safeParse({ reason: "" }).success);
  assert.ok(!reasonSchema.safeParse({ reason: "ab" }).success);
});
