import { notFound } from "next/navigation";
import Link from "next/link";
import { getSale } from "@/data/repositories/sales";
import { formatMXN } from "@/lib/money";
import { Card, Badge, btnSecondary } from "@/components/ui";
import { IconArrowLeft, IconReceipt } from "@/components/icons";
import { statusBadge, fmtFecha, VentasFolio } from "../ui-bits";
import { SaleActions } from "./SaleActions";
import { thCls, tdCls } from "@/components/ui";

export const runtime = "nodejs";

function fmtFechaHora(iso: string): string {
  return new Date(iso).toLocaleString("es-MX", {
    timeZone: "America/Merida",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default async function VentaDetallePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const sale = getSale(id);
  if (!sale) notFound();

  // Saldo posterior: acumulado de pagos vigentes en orden original (historial recalculado tras anulaciones).
  let acumulado = 0;
  const saldos = new Map<string, number | null>();
  for (const p of sale.payments) {
    if (p.voidedAt) {
      saldos.set(p.id, null);
    } else {
      acumulado += p.amountCents;
      saldos.set(p.id, Math.max(0, sale.totalCents - acumulado));
    }
  }

  return (
    <div className="max-w-3xl space-y-5">
      <Link
        href="/ventas"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-800 transition-colors hover:text-emerald-900"
      >
        <IconArrowLeft size={15} />
        Volver a ventas
      </Link>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 bg-slate-50/60 px-6 py-5">
          <div className="min-w-0 flex-1">
            <h1 className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-900">
              Venta <VentasFolio id={sale.id} />
            </h1>
            <p className="mt-0.5 text-xs text-slate-500">
              {fmtFecha(sale.createdAt)} ·{" "}
              <Link href={`/clientes/${sale.customerId}`} className="font-medium text-emerald-800 hover:underline">
                {sale.customerName}
              </Link>
            </p>
          </div>
          {statusBadge(sale.status)}
        </div>

        {sale.cancelledAt && (
          <p className="border-b border-red-100 bg-red-50 px-6 py-3 text-sm text-red-700">
            <strong>Cancelada:</strong> {sale.cancellationReason} ({fmtFechaHora(sale.cancelledAt)}). Los importes se conservan como historial y no participan en la cobranza.
          </p>
        )}

        <div className="divide-y divide-slate-100 px-6 py-3 md:hidden">
          {sale.items.map((it) => (
            <div key={it.id} className="flex items-baseline justify-between gap-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-sm text-slate-800">{it.productNameSnapshot}</p>
                <p className="text-xs tabular-nums text-slate-500">{it.quantity} × {formatMXN(it.unitPriceCents)}</p>
              </div>
              <p className="shrink-0 text-sm font-medium tabular-nums text-slate-900">{formatMXN(it.unitPriceCents * it.quantity)}</p>
            </div>
          ))}
        </div>
        <div className="hidden overflow-x-auto px-6 py-5 md:block">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-200">
                <th className={thCls + " pl-0"}>Producto</th>
                <th className={thCls}>Cant.</th>
                <th className={thCls}>P. unitario</th>
                <th className={thCls + " pr-0 text-right"}>Importe</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sale.items.map((it) => (
                <tr key={it.id}>
                  <td className={tdCls + " pl-0"}>{it.productNameSnapshot}</td>
                  <td className={tdCls}>{it.quantity}</td>
                  <td className={tdCls}>{formatMXN(it.unitPriceCents)}</td>
                  <td className={tdCls + " pr-0 text-right font-medium"}>{formatMXN(it.unitPriceCents * it.quantity)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <dl className="grid grid-cols-3 gap-4 border-t border-slate-100 px-6 py-4 text-sm">
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">Total</dt>
            <dd className="mt-0.5 font-bold tabular-nums text-slate-900">{formatMXN(sale.totalCents)}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">Pagado</dt>
            <dd className="mt-0.5 font-bold tabular-nums text-emerald-700">{formatMXN(sale.paidCents)}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">Saldo</dt>
            <dd className={`mt-0.5 font-bold tabular-nums ${sale.balanceCents > 0 && !sale.cancelledAt ? "text-red-600" : "text-slate-900"}`}>
              {sale.cancelledAt ? "—" : formatMXN(sale.balanceCents)}
            </dd>
          </div>
        </dl>
      </Card>

      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-sm font-bold text-slate-900">Historial de pagos</h2>
          <a href={`/api/sales/${sale.id}/receipt`} target="_blank" rel="noreferrer" className={btnSecondary + " !px-3 !py-1.5 text-xs"}>
            <IconReceipt size={14} />
            Comprobante PDF
          </a>
        </div>
        {sale.payments.length === 0 ? (
          <p className="px-6 py-6 text-sm text-slate-500">Sin pagos registrados — la venta quedó a crédito completo.</p>
        ) : (
          <>
          <div className="divide-y divide-slate-100 md:hidden">
            {sale.payments.map((p) => (
              <div key={p.id} className={`px-6 py-3 ${p.voidedAt ? "bg-red-50/40" : ""}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm text-slate-800">{p.kind === "initial" ? "Pago inicial" : "Abono"}</p>
                    <p className="text-xs text-slate-500">{fmtFechaHora(p.createdAt)}</p>
                  </div>
                  {p.voidedAt ? <Badge tone="danger">Anulado</Badge> : <Badge tone="success">Vigente</Badge>}
                </div>
                <div className="mt-1.5 flex items-end justify-between gap-2">
                  <div className="text-xs">
                    <p className={`text-base font-bold tabular-nums ${p.voidedAt ? "text-red-500 line-through" : "text-slate-900"}`}>{formatMXN(p.amountCents)}</p>
                    <p className="mt-0.5 text-slate-500">Saldo posterior: {p.voidedAt ? "—" : formatMXN(saldos.get(p.id) ?? 0)}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <a href={`/api/payments/${p.id}/receipt`} target="_blank" rel="noreferrer" className="text-xs font-medium text-emerald-800 hover:underline">
                      PDF
                    </a>
                    {!p.voidedAt && p.kind === "installment" && !sale.cancelledAt && (
                      <SaleActions mode="void" saleId={sale.id} paymentId={p.id} />
                    )}
                  </div>
                </div>
                {p.voidedAt && <p className="mt-1 text-xs text-slate-500">{p.voidReason}</p>}
              </div>
            ))}
          </div>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/60">
                  <th className={thCls}>Fecha</th>
                  <th className={thCls}>Tipo</th>
                  <th className={thCls}>Monto</th>
                  <th className={thCls}>Saldo posterior</th>
                  <th className={thCls}>Estado</th>
                  <th className={thCls + " w-px"}><span className="sr-only">Acciones</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sale.payments.map((p) => (
                  <tr key={p.id} className={p.voidedAt ? "bg-red-50/40" : undefined}>
                    <td className={tdCls + " whitespace-nowrap"}>{fmtFechaHora(p.createdAt)}</td>
                    <td className={tdCls}>{p.kind === "initial" ? "Pago inicial" : "Abono"}</td>
                    <td className={tdCls + ` font-medium ${p.voidedAt ? "text-red-500 line-through" : ""}`}>{formatMXN(p.amountCents)}</td>
                    <td className={tdCls}>{p.voidedAt ? "—" : formatMXN(saldos.get(p.id) ?? 0)}</td>
                    <td className={tdCls}>
                      {p.voidedAt ? (
                        <Badge tone="danger">Anulado</Badge>
                      ) : (
                        <Badge tone="success">Vigente</Badge>
                      )}
                      {p.voidedAt && <p className="mt-1 max-w-40 text-xs text-slate-500">{p.voidReason}</p>}
                    </td>
                    <td className={tdCls + " w-px whitespace-nowrap text-right"}>
                      <a href={`/api/payments/${p.id}/receipt`} target="_blank" rel="noreferrer" className="mr-3 text-xs font-medium text-emerald-800 hover:underline">
                        PDF
                      </a>
                      {!p.voidedAt && p.kind === "installment" && !sale.cancelledAt && (
                        <SaleActions mode="void" saleId={sale.id} paymentId={p.id} />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </Card>

      <SaleActions mode="manage" saleId={sale.id} status={sale.status} balanceCents={sale.balanceCents} />
    </div>
  );
}
