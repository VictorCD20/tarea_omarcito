import { runMigrations } from "../src/lib/migrate";
import { getDb, dbFilePath } from "../src/lib/db";

const applied = runMigrations(getDb());
console.log(`BD: ${dbFilePath()}`);
if (applied.length === 0) {
  console.log("Migraciones: ninguna pendiente (esquema al día).");
} else {
  console.log(`Migraciones aplicadas: ${applied.join(", ")}`);
}
