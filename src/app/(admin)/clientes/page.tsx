import { listCustomers } from "@/data/repositories/customers";
import { PageHeader } from "@/components/ui";
import { CustomersTable } from "./CustomersTable";

export const runtime = "nodejs";

export default async function ClientesPage({ searchParams }: { searchParams: Promise<{ search?: string }> }) {
  const { search } = await searchParams;
  const customers = listCustomers(search);
  return (
    <div>
      <PageHeader title="Clientes" description="Directorio de clientes y acceso a su estado de cuenta." />
      <CustomersTable customers={customers} initialSearch={search ?? ""} />
    </div>
  );
}
