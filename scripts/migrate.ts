import { runMigrations } from "../src/lib/migrate";
import { dbFilePath } from "../src/lib/db";

const applied = runMigrations();
console.log(`BD: ${dbFilePath()}`);
if (applied.length === 0) {
  console.log("Migraciones: ninguna pendiente (esquema al día).");
} else {
  console.log(`Migraciones aplicadas: ${applied.join(", ")}`);
}
