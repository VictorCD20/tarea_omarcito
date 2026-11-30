import { listProducts } from "@/data/repositories/products";
import { ProductsTable } from "./ProductsTable";

export const runtime = "nodejs";

export default async function ProductosPage({ searchParams }: { searchParams: Promise<{ search?: string }> }) {
  const { search } = await searchParams;
  const products = listProducts(search);
  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">Productos</h1>
      <ProductsTable products={products} initialSearch={search ?? ""} />
    </div>
  );
}
