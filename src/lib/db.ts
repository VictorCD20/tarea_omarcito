import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

const dbPath = process.env.DATABASE_PATH ?? "data/demo.db";
const absolute = path.isAbsolute(dbPath) ? dbPath : path.join(process.cwd(), dbPath);

let instance: DatabaseSync | null = null;

export function getDb(): DatabaseSync {
  if (!instance) {
    fs.mkdirSync(path.dirname(absolute), { recursive: true });
    instance = new DatabaseSync(absolute);
    instance.exec("PRAGMA foreign_keys = ON;");
    instance.exec("PRAGMA journal_mode = WAL;");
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
