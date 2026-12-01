# Arquitectura

```
Navegador → interfaz Next.js (App Router) → Route Handlers /api → repositorios (reglas de negocio) → SQLite (node:sqlite)
```

## Capas

| Capa | Ubicación | Responsabilidad |
|---|---|---|
| Presentación | `src/app/(admin)/**`, `src/components/` | Server Components por defecto; Client Components solo donde hay interacción (formularios, modales, filtros, nav) |
| API | `src/app/api/**/route.ts` | Validación de entrada (Zod), guard de sesión, traducción de errores de dominio a HTTP |
| Dominio/datos | `src/data/repositories/` | Consultas y transacciones; los códigos de conflicto se lanzan como `RepoError` |
| Persistencia | `src/lib/db.ts` + `src/data/migrations/` | Conexión única `DatabaseSync`, migraciones SQL versionadas, auto-init en Vercel |
| Soporte | `src/lib/` | sesión (cookie HttpOnly firmada), money (centavos), pdf (pdf-lib), helpers JSON |

## Decisiones clave

- **Runtime Node** (`export const runtime = "nodejs"`), no Edge — requerido por `node:sqlite`.
- **Montos en centavos enteros**; formateo solo en UI (`formatMXN`). Los totales siempre se calculan en servidor.
- **Componentes cliente mínimos**: `CustomersTable`, `ProductsTable`, `SalesTable`, `SaleForm`, `SaleActions`, `AdminNav`, `LogoutButton`, `MonthPicker`, `LoginForm`, toasts.
- **Responsivo**: sidebar fijo en `md+`; barra inferior de íconos fija en `<md`; las tablas se transforman en tarjetas apiladas en móvil (el scroll horizontal anidado rompía el pan del viewport móvil).
- **Guard de sesión doble**: `(admin)/layout.tsx` redirige a `/login` sin sesión; `requireUser()` protege cada Route Handler (401 `NO_SESSION`).
- **`apiFetch`** en cliente: ante 401 redirige a `/login` (sesión expirada en medio del uso).
- **PDFs** se generan bajo demanda desde registros persistidos (`pdf-lib`); ventas canceladas y abonos anulados se identifican visualmente en el documento. No fiscales.

## Persistencia y despliegue

- Archivo `data/demo.db` (gitignoreado); migraciones + seed determinista lo regeneran (`npm run setup`, `db:reset`).
- **`DATABASE_PATH`** configurable por entorno.
- **Vercel:** filesystem de solo lectura → `db.ts` usa `/tmp/demo.db` y auto-ejecuta migraciones + seed al primer `getDb()` (instancias efímeras; los datos se recrean en frío — demo sin persistencia garantizada). `outputFileTracingIncludes` copia los `.sql` al bundle del lambda.
- Escenario productivo documentado por el equipo: VPS con volumen persistente (ver `docs/despliegue.md` y documento maestro).

## Sesión (simulación académica)

Cookie HttpOnly firmada con `SESSION_SECRET`, SameSite, Secure en HTTPS y expiración; logout invalida en servidor. Contraseña demo por `DEMO_ADMIN_PASSWORD` con hash. Mensajes de login genéricos. No hay registro público ni contraseñas en localStorage.
