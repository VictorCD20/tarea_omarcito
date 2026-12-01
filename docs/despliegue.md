# Despliegue

## Requisitos

- **Node.js ≥ 22.13** (`node:sqlite` lo exige), npm
- Variables en `.env`: `SESSION_SECRET` (aleatorio largo en producción), `DEMO_ADMIN_PASSWORD`, `DATABASE_PATH` (default `data/demo.db`)

## Local

```bash
npm install && cp .env.example .env
npm run setup     # migraciones + seed → data/demo.db
npm run dev       # desarrollo
npm run build && npm start   # producción local
```

Reset del dataset solo en demo explícito: `npm run db:reset`.

## Red local (demo a compañeros)

`next dev -H 0.0.0.0` expone la app en la LAN; los equipos entran por `http://<ip>:<puerto>`. La IP debe estar en `allowedDevOrigins` de `next.config.ts` o Next 16 bloquea los recursos dev (página sin hidratar). Cada cambio de IP exige actualizar esa lista y reiniciar.

## Vercel (demo pública efímera)

- Push a `main` → deploy automático si el proyecto está conectado al repo (`Settings → Git`).
- `db.ts` detecta `VERCEL` → `DATABASE_PATH=/tmp/demo.db` y **auto-inicializa** (migraciones + seed) en el primer `getDb()`.
- `outputFileTracingIncludes` incluye `src/data/migrations/*.sql` en el lambda — sin eso las migraciones no existirían en producción.
- **Limitación conocida y honesta:** el filesystem de Vercel es efímero y cada instancia fría recrea la BD; los datos cambian/resetean sin aviso. Sirve para exhibir pantallas y flujos, **no garantiza persistencia**. La nota está también en el README para que la demo no se malinterprete.
- Recomendado: definir `SESSION_SECRET` como variable de entorno en el proyecto Vercel.

## Escenario productivo (documental)

El documento maestro del equipo propone VPS con volumen persistente (p. ej. DigitalOcean) + backups + DRP con RTO/RPO — esa es la topología donde SQLite sí persistiría de forma real. La demo en Vercel es solo exhibición y no acredita esa infraestructura; ambas cosas se declaran así para no confundir evaluación con producción.
