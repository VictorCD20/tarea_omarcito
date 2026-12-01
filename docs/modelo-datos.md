# Modelo de datos

SQLite (`node:sqlite`), esquema en `src/data/migrations/001_init.sql`. Integridad referencial activa (`PRAGMA foreign_keys = ON`). **Todos los importes se almacenan como enteros en centavos MXN** — nunca flotantes. Zona horaria de negocio: `America/Merida`.

## Entidades

| Tabla | Campos | Restricciones |
|---|---|---|
| `users` | id, name, email, password_hash, role, active, created_at | email UNIQUE; solo cuentas ficticias; rol `admin` |
| `customers` | id, name, phone, email, active, created_at, updated_at | phone UNIQUE (10 dígitos normalizado); email opcional |
| `products` | id, name, price_cents, description, active, created_at, updated_at | `CHECK (price_cents > 0)` |
| `sales` | id, customer_id → customers, created_at, cancelled_at, cancellation_reason | cancelación conserva el registro; nunca se borra |
| `sale_items` | id, sale_id → sales, product_id → products, product_name_snapshot, unit_price_cents, quantity | precio y nombre **históricos** (snapshot); cantidad > 0 |
| `payments` | id, sale_id → sales, kind (`initial`/`installment`), amount_cents, created_at, voided_at, void_reason | amount > 0; anulación conserva registro |

Índice único parcial `payments_one_initial` en `payments(sale_id) WHERE kind='initial'` → **máximo un pago inicial vigente por venta** a nivel de BD.

## Relaciones

```
customers 1─N sales 1─N sale_items N─1 products
                 └──1─N payments
```

## Campos derivados (no persistidos)

- **Total venta** = Σ `sale_items` (unit_price × quantity) — calculado en servidor desde BD.
- **Pagado** = Σ `payments` vigentes (`voided_at IS NULL`).
- **Saldo** = total − pagado.
- **Estado de venta:** `CANCELADA` si `cancelled_at`; `PAGADA` si saldo = 0; `PENDIENTE` si no.
- **Saldo posterior** (historial de pagos): acumulado de pagos vigentes en el orden original — es historial **recalculado** tras anulaciones; los anulados muestran "—".

## Reglas transaccionales implementadas

- **Venta** (`createSale`): cliente activo + ≥1 producto activo + cantidades válidas; precios leídos desde BD (no del cliente HTTP); venta + items + pago inicial en una transacción; inicial 0 → sin movimiento; inicial > total → `EXCEEDS_TOTAL`.
- **Abono** (`addPayment`): solo venta pendiente; `0 < monto ≤ saldo` validado dentro de transacción → `EXCEEDS_BALANCE`; si liquida → estado PAGADA.
- **Cancelar** (`cancelSale`): motivo obligatorio; conserva items y pagos; bloquea abonos/anulaciones posteriores (`SALE_CANCELLED`); el saldo sale de cobranza.
- **Anular abono** (`voidPayment`): motivo obligatorio; solo abono vigente de venta no cancelada; **el pago inicial no es anulable** (`INITIAL_NOT_VOIDABLE`); conserva el registro identificado.
- **Desactivar cliente:** impedido si tiene deuda vigente (`HAS_DEBT`); excluido de nuevas ventas (`INACTIVE_CUSTOMER`).
- **Producto inactivo:** no vendible (`INACTIVE_PRODUCT`); ventas históricas conservan nombre y precio (snapshot).

## Dataset semilla (determinista)

8 clientes (1 inactivo sin deuda), 12 productos (1 inactivo), 10 ventas en oct-nov 2026 con estados variados y pagos iniciales/parciales. Totales de referencia **octubre**: vendido $3,500.00 · cobrado $1,600.00 · por cobrar $1,900.00 (usados como fixture de verificación).
