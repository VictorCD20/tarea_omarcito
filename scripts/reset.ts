// Reset de la BD — SOLO entorno demo. Borra el archivo SQLite y vuelve a migrar+sembrar.
import fs from "node:fs";
import { dbFilePath, closeDb } from "../src/lib/db";

if (process.env.DEMO_RESET !== "si") {
  console.error('Reset cancelado. Para confirmar en entorno demo ejecuta: DEMO_RESET=si npm run db:reset');
  process.exit(1);
}
closeDb();
for (const suffix of ["", "-wal", "-shm", "-journal"]) {
  const f = dbFilePath() + suffix;
  if (fs.existsSync(f)) fs.rmSync(f);
}
console.log("BD demo eliminada. Ejecuta: npm run db:migrate && npm run db:seed");
