# Manual de usuario — Demo Comercial

Aplicación **demostrativa** (datos ficticios, sello "DEMO" permanente). Rol único: administrador.

## Acceso

1. Abrir la URL de la app → `/login`
2. Correo `admin@example.test` · contraseña `demo1234` (credenciales ficticias)
3. Credenciales inválidas muestran un mensaje genérico sin revelar cuál campo falló
4. **Cerrar sesión:** botón en el sidebar (escritorio) o en la barra superior (móvil)
5. Sin sesión, toda página protegida redirige a `/login`; si la sesión expira en medio del uso, la app redirige sola

## Navegación

- **Escritorio:** menú lateral fijo (Panel, Clientes, Productos, Ventas, Abonos, Comprobantes) con la sección activa marcada
- **Móvil:** barra inferior fija con los mismos accesos (solo íconos)

## Panel (dashboard)

- Selector de mes (formato YYYY-MM): **Vendido**, **Cobrado**, **Por cobrar** y avance de cobro
- Lista de deudores (saldo vigente acumulado, orden descendente) → enlace al cliente
- Resumen de catálogo (clientes/productos activos)

## Clientes

- **Listar/buscar:** nombre o teléfono; estado Activo/Inactivo
- **Nuevo:** botón "Nuevo cliente" → nombre*, teléfono 10 dígitos*, correo opcional. Teléfono duplicado se rechaza
- **Editar / Desactivar:** acciones por fila (o por tarjeta en móvil). Desactivar pide confirmación y **se bloquea si el cliente tiene deuda vigente**; su historial se conserva
- **Detalle** (`/clientes/[id]`): datos, saldo pendiente actual y enlace a sus ventas

## Productos

- Catálogo con búsqueda por nombre; precio en MXN
- **Nuevo/editar:** nombre*, precio > 0*, descripción opcional
- **Desactivar:** con confirmación; no vendible en adelante; las ventas históricas conservan su precio y nombre

## Ventas

- **Listar:** folio, fecha, cliente, total, pagado, saldo y estado (Pendiente/Pagada/Cancelada); filtros por estado y por cliente
- **Nueva** (`/ventas/nueva`): cliente activo → líneas de producto (activos, sin duplicar, cantidades enteras) → total orientativo → pago inicial opcional → confirmar. El servidor calcula precios y total reales
- **Detalle** (`/ventas/[id]`): artículos con precio histórico, totales, historial de pagos con **saldo posterior** recalculado, comprobante PDF de la venta
- **Registrar abono:** botón en el detalle (solo ventas pendientes); monto `> 0` y `≤ saldo` — excedente se rechaza
- **Cancelar venta:** motivo obligatorio; conserva artículos y pagos; el saldo sale de cobranza; bloquea abonos futuros. Es administrativa — no simula devolución bancaria
- **Anular abono:** acción "Anular" por pago con motivo obligatorio; conserva el registro marcado y recalcula el saldo. **El pago inicial no es anulable**

## Abonos

Historial global de todos los movimientos (pagos iniciales y abonos): fecha, cliente, venta, tipo, monto, estado (Vigente/Anulado) y acceso al PDF de cada movimiento.

## Comprobantes

Lista de ventas con botón "PDF de venta" → descarga/abre el comprobante no fiscal. Ventas canceladas y abonos anulados se identifican dentro del documento. Los PDF de cada abono se generan desde el detalle de la venta o desde Abonos.

## Confirmaciones y errores

- Acciones sensibles (desactivar, cancelar, anular) siempre piden motivo/confirmación
- Errores de campo se muestran bajo el input; conflictos de negocio como mensaje en el modal
- Operación exitosa → notificación breve (toast) y la lista se actualiza
- Estados vacíos con pista de qué hacer ("Sin ventas", "Registra abonos desde…")
