import { notFound } from "next/navigation";
import Link from "next/link";
import { getCustomer, customerDebtCents } from "@/data/repositories/customers";
import { formatMXN } from "@/lib/money";
import { Card, Badge, PageHeader } from "@/components/ui";
import { IconArrowLeft } from "@/components/icons";

export const runtime = "nodejs";

export default async function ClienteDetallePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const customer = getCustomer(id);
  if (!customer) notFound();
  const debt = customerDebtCents(id);

  const initials = customer.name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  return (
    <div className="max-w-2xl">
      <Link
        href="/clientes"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-emerald-800 transition-colors hover:text-emerald-900"
      >
        <IconArrowLeft size={15} />
        Volver a clientes
      </Link>

      <Card className="overflow-hidden">
        <div className="flex items-center gap-4 border-b border-slate-100 bg-slate-50/60 px-6 py-5">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-sm font-bold text-white">
            {initials}
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg font-bold tracking-tight text-slate-900">{customer.name}</h1>
            <p className="text-xs text-slate-500">
              Cliente desde {new Date(customer.createdAt).toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric" })}
            </p>
          </div>
          {customer.active ? <Badge tone="success">Activo</Badge> : <Badge>Inactivo</Badge>}
        </div>

        <dl className="grid grid-cols-1 gap-x-6 gap-y-4 px-6 py-5 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">Teléfono</dt>
            <dd className="mt-0.5 font-medium tabular-nums text-slate-800">{customer.phone}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">Correo</dt>
            <dd className="mt-0.5 font-medium text-slate-800">{customer.email ?? "—"}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">Saldo pendiente</dt>
            <dd className={`mt-0.5 text-xl font-bold tabular-nums ${debt > 0 ? "text-red-600" : "text-emerald-700"}`}>
              {formatMXN(debt)}
            </dd>
          </div>
        </dl>

        <p className="border-t border-slate-100 px-6 py-3 text-xs text-slate-500">
          Estado de cuenta:{" "}
          <Link href={`/ventas?cliente=${customer.id}`} className="font-medium text-emerald-800 hover:underline">
            ver ventas y saldos de este cliente
          </Link>
          .
        </p>
      </Card>
    </div>
  );
}
