import { getDb } from "@/lib/db";
import { randomUUID } from "node:crypto";
import type { Product } from "@/types/domain";
import { RepoError } from "./customers";

type Row = { id: string; name: string; price_cents: number; description: string | null; active: number; created_at: string; updated_at: string };

function toProduct(r: Row): Product {
  return { id: r.id, name: r.name, priceCents: r.price_cents, description: r.description, active: r.active === 1, createdAt: r.created_at, updatedAt: r.updated_at };
}

export function listProducts(search?: string): Product[] {
  const db = getDb();
  const rows = search
    ? db.prepare("SELECT * FROM products WHERE name LIKE ? ORDER BY name").all(`%${search}%`)
    : db.prepare("SELECT * FROM products ORDER BY name").all();
  return (rows as Row[]).map(toProduct);
}

export function getProduct(id: string): Product | null {
  const row = getDb().prepare("SELECT * FROM products WHERE id = ?").get(id) as Row | undefined;
  return row ? toProduct(row) : null;
}

export function createProduct(input: { name: string; priceCents: number; description?: string }): Product {
  const now = new Date().toISOString();
  const id = randomUUID();
  getDb()
    .prepare("INSERT INTO products (id, name, price_cents, description, active, created_at, updated_at) VALUES (?,?,?,?,1,?,?)")
    .run(id, input.name, input.priceCents, input.description || null, now, now);
  return getProduct(id)!;
}

export function updateProduct(id: string, input: { name: string; priceCents: number; description?: string }): Product {
  if (!getProduct(id)) throw new RepoError("NOT_FOUND", "Producto no encontrado.");
  getDb()
    .prepare("UPDATE products SET name = ?, price_cents = ?, description = ?, updated_at = ? WHERE id = ?")
    .run(input.name, input.priceCents, input.description || null, new Date().toISOString(), id);
  return getProduct(id)!;
}

export function deactivateProduct(id: string): Product {
  if (!getProduct(id)) throw new RepoError("NOT_FOUND", "Producto no encontrado.");
  getDb().prepare("UPDATE products SET active = 0, updated_at = ? WHERE id = ?").run(new Date().toISOString(), id);
  return getProduct(id)!;
}
