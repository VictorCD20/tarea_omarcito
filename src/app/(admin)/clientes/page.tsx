import { listCustomers } from "@/data/repositories/customers";
import { CustomersTable } from "./CustomersTable";

export const runtime = "nodejs";

export default async function ClientesPage({ searchParams }: { searchParams: Promise<{ search?: string }> }) {
  const { search } = await searchParams;
  const customers = listCustomers(search);
  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">Clientes</h1>
      <CustomersTable customers={customers} initialSearch={search ?? ""} />
    </div>
  );
}
