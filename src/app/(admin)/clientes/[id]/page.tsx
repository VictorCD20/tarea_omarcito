import { notFound } from "next/navigation";
import Link from "next/link";
import { getCustomer, customerDebtCents } from "@/data/repositories/customers";
import { formatMXN } from "@/lib/money";

export const runtime = "nodejs";

export default async function ClienteDetallePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const customer = getCustomer(id);
  if (!customer) notFound();
  const debt = customerDebtCents(id);

  return (
    <div className="max-w-2xl space-y-4">
      <Link href="/clientes" className="text-sm font-medium text-sky-700 hover:underline">← Volver a clientes</Link>
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="mb-4 flex items-center justify-between">
          <h1 className="text-xl font-bold">{customer.name}</h1>
          {customer.active ? (
            <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800">Activo</span>
          ) : (
            <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-medium text-slate-600">Inactivo</span>
          )}
        </div>
        <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
          <div><dt className="text-slate-500">Teléfono</dt><dd className="font-medium">{customer.phone}</dd></div>
          <div><dt className="text-slate-500">Correo</dt><dd className="font-medium">{customer.email ?? "—"}</dd></div>
          <div><dt className="text-slate-500">Saldo pendiente</dt><dd className={"font-bold " + (debt > 0 ? "text-red-600" : "text-green-700")}>{formatMXN(debt)}</dd></div>
          <div><dt className="text-slate-500">Cliente desde</dt><dd className="font-medium">{new Date(customer.createdAt).toLocaleDateString("es-MX")}</dd></div>
        </dl>
        <p className="mt-4 text-xs text-slate-500">El estado de cuenta detallado (ventas y abonos) se implementará en la fase F4.</p>
      </div>
    </div>
  );
}
