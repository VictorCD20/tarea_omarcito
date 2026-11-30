import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { runMigrations } from "./migrate";
import { runSeed } from "../data/seed/seed";

// En Vercel el filesystem del despliegue es de solo lectura; /tmp es el único
// directorio escribible. El archivo es efímero: se recrea (migra + seed) en
// cada instancia nueva. Solo para demo pública; no garantiza persistencia.
const dbPath = process.env.DATABASE_PATH ?? (process.env.VERCEL ? "/tmp/demo.db" : "data/demo.db");
const absolute = path.isAbsolute(dbPath) ? dbPath : path.join(process.cwd(), dbPath);

let instance: DatabaseSync | null = null;

export function getDb(): DatabaseSync {
  if (!instance) {
    fs.mkdirSync(path.dirname(absolute), { recursive: true });
    instance = new DatabaseSync(absolute);
    instance.exec("PRAGMA foreign_keys = ON;");
    instance.exec("PRAGMA journal_mode = WAL;");
    // Auto-inicialización idempotente: aplica migraciones pendientes y, si la
    // BD está vacía, el seed determinista. Necesario en Vercel (/tmp efímero)
    // y conveniente en local (elimina el setup manual).
    runMigrations(instance);
    runSeed(instance);
  }
  return instance;
}

export function dbFilePath(): string {
  return absolute;
}

/** Solo para pruebas/reset controlado. */
export function closeDb(): void {
  instance?.close();
  instance = null;
}
