import Link from "next/link";
import { monthIndicators, listDebtors, catalogCounts } from "@/data/repositories/dashboard";
import { formatMXN } from "@/lib/money";
import { PageHeader, Card, StatCard, EmptyState, Badge } from "@/components/ui";
import { IconTrendingUp, IconWallet, IconClock, IconCart, IconUsers, IconPackage } from "@/components/icons";
import { MonthPicker } from "./MonthPicker";

export const runtime = "nodejs";

function currentMonthMerida(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Merida",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === "year")!.value;
  const m = parts.find((p) => p.type === "month")!.value;
  return `${y}-${m}`;
}

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const { month: raw } = await searchParams;
  const month = raw && /^\d{4}-(0[1-9]|1[0-2])$/.test(raw) ? raw : currentMonthMerida();

  const ind = monthIndicators(month);
  const debtors = listDebtors(6);
  const counts = catalogCounts();

  const monthLabel = new Date(`${month}-02T12:00:00-06:00`).toLocaleDateString("es-MX", { month: "long", year: "numeric" });
  const cobroPct = ind.vendidoCents > 0 ? Math.min(100, Math.round((ind.cobradoCents / ind.vendidoCents) * 100)) : 0;

  return (
    <div>
      <PageHeader title="Panel" description={`Indicadores de ${monthLabel}. Vendido, cobrado y por cobrar se calculan sobre ventas vigentes.`}>
        <MonthPicker value={month} />
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Vendido vigente"
          value={formatMXN(ind.vendidoCents)}
          hint={`${ind.ventasCount} venta${ind.ventasCount === 1 ? "" : "s"} no cancelada${ind.ventasCount === 1 ? "" : "s"} del mes`}
          icon={<IconTrendingUp size={18} />}
          tone="emerald"
        />
        <StatCard
          label="Cobrado"
          value={formatMXN(ind.cobradoCents)}
          hint="Pagos vigentes recibidos en el mes"
          icon={<IconWallet size={18} />}
          tone="slate"
        />
        <StatCard
          label="Por cobrar"
          value={formatMXN(ind.porCobrarCents)}
          hint="Saldo actual de las ventas del mes"
          icon={<IconClock size={18} />}
          tone="amber"
        />
      </div>

      <Card className="mt-4 p-5">
        <div className="mb-2 flex items-center justify-between text-sm">
          <p className="font-medium text-slate-700">Avance de cobro del mes</p>
          <p className="tabular-nums font-semibold text-slate-900">{cobroPct}%</p>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div className="h-full rounded-full bg-emerald-600 transition-[width] duration-500" style={{ width: `${cobroPct}%` }} />
        </div>
        <p className="mt-2 text-xs text-slate-500">
          Cobrado sobre lo vendido vigente del mes. No equivale al saldo total: los abonos pueden cubrir ventas de meses anteriores.
        </p>
      </Card>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="text-sm font-bold text-slate-900">Clientes con saldo pendiente</h2>
            <Badge tone="warn">Cobranza</Badge>
          </div>
          {debtors.length === 0 ? (
            <div className="px-5 py-8 text-center text-sm text-slate-500">Sin saldos pendientes. Todo está cobrado.</div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {debtors.map((d) => (
                <li key={d.customerId}>
                  <Link href={`/clientes/${d.customerId}`} className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-emerald-50/40">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-600">
                      {d.name.split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-800">{d.name}</p>
                      <p className="text-xs text-slate-500">
                        {d.phone} · {d.salesCount} venta{d.salesCount === 1 ? "" : "s"} abierta{d.salesCount === 1 ? "" : "s"}
                      </p>
                    </div>
                    <p className="tabular-nums text-sm font-bold text-red-600">{formatMXN(d.debtCents)}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <h2 className="mb-3 text-sm font-bold text-slate-900">Resumen del catálogo</h2>
            <ul className="space-y-3 text-sm">
              <li className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/15">
                  <IconUsers size={16} />
                </span>
                <span className="flex-1 text-slate-600">Clientes activos</span>
                <span className="tabular-nums font-bold text-slate-900">{counts.customersActive}</span>
              </li>
              <li className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/15">
                  <IconPackage size={16} />
                </span>
                <span className="flex-1 text-slate-600">Productos activos</span>
                <span className="tabular-nums font-bold text-slate-900">{counts.productsActive}</span>
              </li>
              <li className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/15">
                  <IconCart size={16} />
                </span>
                <span className="flex-1 text-slate-600">Ventas del mes</span>
                <span className="tabular-nums font-bold text-slate-900">{ind.ventasCount}</span>
              </li>
            </ul>
          </Card>

          <Card className="border-dashed p-5">
            <h2 className="mb-2 text-sm font-bold text-slate-900">Próximas fases</h2>
            <p className="text-xs text-pretty text-slate-500">
              El registro de ventas, abonos y comprobantes PDF se habilita en las fases F3–F5. Las cifras de arriba ya se calculan
              sobre los datos reales del seed.
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <Badge tone="muted">Ventas · F3</Badge>
              <Badge tone="muted">Abonos · F4</Badge>
              <Badge tone="muted">Comprobantes · F5</Badge>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
