# Demo Comercial — Gestión de clientes, ventas y abonos

Aplicación web **demostrativa** para administrar clientes, productos, ventas a crédito y abonos (pagos parciales) de un microemprendimiento, con indicadores de cobranza y comprobantes PDF no fiscales.

Proyecto académico — Formulación de Proyectos de TI. **Todos los datos son ficticios** (personas, correos `example.test`, teléfonos de prueba). La autenticación es una simulación académica, no un sistema de identidad productivo.

## Stack

- **Next.js 16** (App Router, Route Handlers) + React 19 + TypeScript estricto
- **Tailwind CSS v4** + Zod (validación) + pdf-lib (comprobantes)
- **SQLite** vía `node:sqlite` (nativo de Node, sin dependencia externa), migraciones versionadas + seed determinista

## Requisitos

- **Node.js ≥ 22.13** (por `node:sqlite`; verificar con `node -v`)
- npm

## Inicio rápido

```bash
npm install
cp .env.example .env
npm run setup    # crea data/demo.db: migraciones + datos semilla
npm run dev      # http://localhost:3000
```

Acceso demo: `admin@example.test` / `demo1234` (cuenta ficticia, definida en `.env`).

## Scripts

| Comando | Función |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` / `npm start` | Build de producción / servidor |
| `npm run setup` | Migraciones + seed (crea `data/demo.db`) |
| `npm run db:migrate` / `db:seed` / `db:reset` | Aplicar migraciones / sembrar / resetear dataset demo |
| `npm test` | Pruebas (node:test vía tsx) |

La base `data/demo.db` está en `.gitignore`; se regenera con `npm run setup` o `db:reset` (solo entorno demo).

## Estructura

```
src/
  app/(admin)/     Panel protegido: dashboard, clientes, productos, ventas, abonos, comprobantes
  app/api/         Route Handlers (JSON {data}|{error:{code,message,fields?}})
  app/login/       Acceso simulado
  components/      UI compartida (tablas/tarjetas, modales, badges, toasts, íconos)
  data/
    migrations/    SQL versionado (001_init.sql)
    seed/          Dataset determinista ficticio
    repositories/  Acceso a datos + reglas de negocio transaccionales
  lib/             db, sesión, validadores Zod, money (centavos), pdf, api helpers
docs/              Documentación técnica y UAT (ver docs/)
```

## Despliegue

- **Local / red local:** `npm run dev` (`allowedDevOrigins` ya incluye `localhost`, `127.0.0.1` y la IP LAN configurada).
- **Demo pública en Vercel:** la app detecta `VERCEL` y auto-inicializa `/tmp/demo.db` (migraciones + seed) al primer acceso. **Aviso:** el filesystem de Vercel es efímero — los datos se recrean en cada instancia fría; sirve para exhibir pantallas, **no hay persistencia garantizada**. El escenario productivo documentado (VPS con volumen persistente) está en `docs/despliegue.md` y en el documento maestro del proyecto.

Ver `docs/` para modelo de datos, arquitectura, contrato API, manual de usuario, pruebas UAT y despliegue.
