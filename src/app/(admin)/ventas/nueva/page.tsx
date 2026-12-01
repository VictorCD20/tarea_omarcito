import Link from "next/link";
import { listCustomers } from "@/data/repositories/customers";
import { listProducts } from "@/data/repositories/products";
import { PageHeader } from "@/components/ui";
import { IconArrowLeft } from "@/components/icons";
import { SaleForm } from "./SaleForm";

export const runtime = "nodejs";

export default async function NuevaVentaPage() {
  const customers = listCustomers().filter((c) => c.active);
  const products = listProducts().filter((p) => p.active);
  return (
    <div className="max-w-3xl">
      <Link
        href="/ventas"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-emerald-800 transition-colors hover:text-emerald-900"
      >
        <IconArrowLeft size={15} />
        Volver a ventas
      </Link>
      <PageHeader title="Nueva venta" description="Selecciona cliente y productos. Los precios se calculan en el servidor; el total mostrado es orientativo." />
      <SaleForm customers={customers} products={products} />
    </div>
  );
}
