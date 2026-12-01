import Link from "next/link";
import { listSales } from "@/data/repositories/sales";
import { listCustomers } from "@/data/repositories/customers";
import { PageHeader, btnPrimary } from "@/components/ui";
import { IconPlus } from "@/components/icons";
import { SalesTable } from "./SalesTable";

export const runtime = "nodejs";

export default async function VentasPage({ searchParams }: { searchParams: Promise<{ status?: string; cliente?: string }> }) {
  const { status, cliente } = await searchParams;
  const sales = listSales({ status, customerId: cliente });
  const customers = listCustomers();
  return (
    <div>
      <PageHeader title="Ventas" description="Registro de ventas a crédito y control de saldos por cliente.">
        <Link href="/ventas/nueva" className={btnPrimary}>
          <IconPlus size={15} />
          Nueva venta
        </Link>
      </PageHeader>
      <SalesTable sales={sales} customers={customers} initialStatus={status ?? ""} initialCustomer={cliente ?? ""} />
    </div>
  );
}
