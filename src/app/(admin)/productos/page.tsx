import { listProducts } from "@/data/repositories/products";
import { PageHeader } from "@/components/ui";
import { ProductsTable } from "./ProductsTable";

export const runtime = "nodejs";

export default async function ProductosPage({ searchParams }: { searchParams: Promise<{ search?: string }> }) {
  const { search } = await searchParams;
  const products = listProducts(search);
  return (
    <div>
      <PageHeader title="Productos" description="Catálogo de productos activos y sus precios vigentes." />
      <ProductsTable products={products} initialSearch={search ?? ""} />
    </div>
  );
}
