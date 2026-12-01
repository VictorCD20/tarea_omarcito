# Pruebas UAT — Demo Comercial

Verificación de aceptación por historia de usuario. Evidencia reproducible: capturas en `docs/evidence/` y suite automatizada `npm test` (16 casos, node:test sobre BD temporal con migraciones + seed reales).

**Leyenda:** ✅ verificado en esta entrega · ⚠️ verificado parcial (ver nota)

## Automatizado (`tests/`)

| Caso | Cubre | Resultado |
|---|---|---|
| Seed determinista: 8 clientes / 12 productos / 10 ventas | US19 dataset | ✅ |
| Dashboard octubre: vendido $3,500 / cobrado $1,600 / por cobrar $1,900 | US20 bases | ✅ |
| Deudores: saldo > 0, orden descendente | US20 | ✅ |
| Venta: total/saldo calculados en servidor, snapshot de precio | US09 | ✅ |
| Venta rechazada: cliente inactivo / inicial > total | US09, US05 | ✅ |
| Abono: registra, excedente → EXCEEDS_BALANCE, anulación recalcula | US13, US16 | ✅ |
| Pago inicial no anulable | US16 delimitación | ✅ |
| Cancelación: conserva historial, bloquea abonos, doble cancelación | US11 | ✅ |
| Cliente con deuda no desactivable | US05 | ✅ |
| Money: formatMXN / mxnToCents | base | ✅ |
| Validadores: teléfono, cliente, venta, abono, motivo | base | ✅ |

## Manual (verificado en navegador, evidencia en `docs/evidence/`)

| US | Caso | Resultado |
|---|---|---|
| US01 | Login válido → dashboard; inválido → mensaje genérico; rutas protegidas redirigen; logout | ✅ |
| US02–US04 | Alta/búsqueda/edición de cliente, validaciones y teléfono único | ✅ |
| US05 | Desactivar con confirmación; bloqueo por deuda | ✅ |
| US06–US08 | Alta/búsqueda/edición/desactivación de producto; inactivo no vendible | ✅ |
| US09 | Registrar venta: líneas dinámicas, total orientativo, pago inicial | ✅ |
| US10 | Listar ventas con filtros estado/cliente | ✅ |
| US11 | Cancelar con motivo → badge Cancelada + nota administrativa | ✅ |
| US12 | Detalle: items, totales, historial de pagos con saldo posterior | ✅ |
| US13–US15 | Abono desde detalle; historial global /abonos | ✅ |
| US16 | Anular abono con motivo → registro conservado marcado | ✅ |
| US17–US18 | PDF de venta y de pago; sello CANCELADA/ANULADO; "no fiscal" | ✅ |
| US19 | Datos reales en dashboard (no cifras fijas) | ✅ |
| UX | Responsivo 390px/768px/1440px; nav inferior fija móvil; sidebar fijo escritorio; tarjetas en lugar de tablas <md | ✅ |
| UX | Estados: skeleton de carga, empty states, error boundary, 404, toasts de éxito, redirect 401 | ✅ |

## Notas de honestidad

- Las pruebas manuales se ejecutaron contra el dataset semilla; las capturas corresponden a las builds indicadas por fecha del repositorio.
- La demo en Vercel usa `/tmp` efímero: los flujos funcionan pero los datos pueden regenerarse en frío — **no cuenta como persistencia** ni como UAT de producción.
- UAT de checklist pre-producción (P01–P11 del documento maestro): este reporte acredita las entradas verificables en código (guard de sesión, validaciones, reglas de negocio, dataset reproducible, build/lint reproducible).
