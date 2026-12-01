# Contrato API

Route Handlers bajo `/api`. Todas las rutas (excepto `POST /api/auth/login`) requieren sesión → `401 {error:{code:"NO_SESSION"}}`.

**Sobre JSON uniforme:**
- Éxito: `{ "data": … }` — 200 / 201
- Error: `{ "error": { "code": "…", "message": "…", "fields": {…}? } }`
- Códigos HTTP: 400 entrada inválida · 401 sin sesión · 404 recurso ausente · 409 conflicto de negocio · 500 interno
- Importes en **centavos enteros** (`amountCents`, `priceCents`, `initialPaymentCents`). PDFs: `application/pdf`, nombre seguro, estado cancelada/anulado identificado.

## Auth

| Ruta | Función | Cuerpo / respuesta |
|---|---|---|
| `POST /api/auth/login` | Verifica credenciales demo y crea sesión | `{email, password}` → `{data:{user}}`; 401 genérico si inválidas |
| `POST /api/auth/logout` | Cierra sesión | → `{data:{ok:true}}` |
| `GET /api/auth/session` | Verifica sesión | → `{data:{user}}` o 401 |

## Clientes

| Ruta | Función | Notas |
|---|---|---|
| `GET /api/customers` | Lista clientes | `?search=` filtra por nombre o teléfono |
| `POST /api/customers` | Crea cliente | `{name, phone, email?}`; phone 10 dígitos único → 409 `DUPLICATE_PHONE` |
| `GET /api/customers/[id]` | Detalle | 404 si no existe |
| `PATCH /api/customers/[id]` | Edita | mismas validaciones que el alta |
| `POST /api/customers/[id]/deactivate` | Desactiva | 409 `HAS_DEBT` si tiene saldo vigente |
| `GET /api/customers/[id]/statement` | Estado de cuenta | `{customer, sales[], debtCents}` |

## Productos

| Ruta | Función | Notas |
|---|---|---|
| `GET /api/products` | Lista productos | `?search=` por nombre |
| `POST /api/products` | Crea | `{name, priceCents>0, description?}` |
| `GET /api/products/[id]` | Detalle | |
| `PATCH /api/products/[id]` | Edita | |
| `POST /api/products/[id]/deactivate` | Desactiva | queda excluido de nuevas ventas |

## Ventas

| Ruta | Función | Notas |
|---|---|---|
| `GET /api/sales` | Lista ventas | `?status=pendiente\|pagada\|cancelada`, `?customerId=` |
| `POST /api/sales` | Registra venta | `{customerId, items:[{productId,quantity}], initialPaymentCents}` → 201. Total y precios calculados desde BD. Errores: `INACTIVE_CUSTOMER`, `INACTIVE_PRODUCT`, `EXCEEDS_TOTAL` (409) |
| `GET /api/sales/[id]` | Detalle con items y pagos | |
| `POST /api/sales/[id]/cancel` | Cancela con motivo | `{reason}`; conserva historial; 409 `ALREADY_CANCELLED` |

## Pagos / abonos

| Ruta | Función | Notas |
|---|---|---|
| `GET /api/sales/[id]/payments` | Historial de pagos de la venta | incluye anulados identificados |
| `POST /api/sales/[id]/payments` | Registra abono | `{amountCents}`; `0 < monto ≤ saldo` → 409 `EXCEEDS_BALANCE`, `SALE_CANCELLED` |
| `POST /api/payments/[id]/void` | Anula abono | `{reason}`; 409 `ALREADY_VOIDED`, `INITIAL_NOT_VOIDABLE`, `SALE_CANCELLED` |

## Comprobantes PDF

| Ruta | Función |
|---|---|
| `GET /api/sales/[id]/receipt` | PDF de venta (sello "VENTA CANCELADA" si aplica) |
| `GET /api/payments/[id]/receipt` | PDF de pago (sello "ABONO ANULADO" si aplica) |

## Dashboard

| Ruta | Función | Notas |
|---|---|---|
| `GET /api/dashboard` | Indicadores del mes | `?month=YYYY-MM` (default: mes actual America/Merida) → `{month, ventasCount, vendidoCents, cobradoCents, porCobrarCents, customersActive, productsActive}`; 400 `INVALID_MONTH` |
| `GET /api/dashboard/debtors` | Top deudores | `{customerId, name, phone, debtCents, salesCount}` orden descendente |

**Bases de los indicadores:** vendido = ventas no canceladas creadas en el mes; cobrado = pagos vigentes recibidos en el mes de ventas no canceladas; porCobrar = saldo actual de ventas no canceladas del mes. No asumir `vendido − cobrado = porCobrar`.

## Ejemplos

```bash
# Venta: 2×$250.00 + 1×$800.00 con inicial $500.00 → total $1,300.00, saldo $800.00
POST /api/sales {"customerId":"cus-001","items":[{"productId":"pro-001","quantity":2},{"productId":"pro-003","quantity":1}],"initialPaymentCents":50000}

# Abono $300.00
POST /api/sales/vta-0010/payments {"amountCents":30000}

# Cancelar / anular con motivo
POST /api/sales/vta-0010/cancel {"reason":"Error de captura"}
POST /api/payments/pag-0004/void {"reason":"Pago duplicado"}
```
