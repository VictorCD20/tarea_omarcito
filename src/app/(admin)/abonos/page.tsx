import Link from "next/link";
import { listAllPayments } from "@/data/repositories/payments";
import { formatMXN } from "@/lib/money";
import { PageHeader, Badge, EmptyState, thCls, tdCls } from "@/components/ui";
import { IconCoins } from "@/components/icons";
import { fmtFecha, VentasFolio } from "../ventas/ui-bits";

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

export default async function AbonosPage() {
  const payments = listAllPayments();
  return (
    <div>
      <PageHeader
        title="Abonos"
        description="Historial global de pagos iniciales y abonos. El registro y la anulación se hacen desde el detalle de cada venta."
      />
      {payments.length === 0 ? (
        <EmptyState icon={<IconCoins size={20} />} title="Sin pagos registrados" hint="Registra abonos desde el detalle de una venta pendiente." />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
          <table className="w-full">
            <thead className="border-b border-slate-200 bg-slate-50/80">
              <tr>
                <th className={thCls}>Fecha</th>
                <th className={thCls}>Cliente</th>
                <th className={thCls}>Venta</th>
                <th className={thCls}>Tipo</th>
                <th className={thCls}>Monto</th>
                <th className={thCls}>Estado</th>
                <th className={thCls}><span className="sr-only">Comprobante</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payments.map((p) => (
                <tr key={p.id} className={`transition-colors hover:bg-emerald-50/40 ${p.voidedAt ? "bg-red-50/40" : ""}`}>
                  <td className={tdCls + " whitespace-nowrap"}>{fmtFechaHora(p.createdAt)}</td>
                  <td className={tdCls + " whitespace-nowrap"}>{p.customerName}</td>
                  <td className={tdCls}>
                    <Link href={`/ventas/${p.saleId}`} className="font-medium text-emerald-800 hover:underline">
                      <VentasFolio id={p.saleId} />
                    </Link>
                  </td>
                  <td className={tdCls}>{p.kind === "initial" ? "Pago inicial" : "Abono"}</td>
                  <td className={tdCls + ` font-medium ${p.voidedAt ? "text-red-500 line-through" : ""}`}>{formatMXN(p.amountCents)}</td>
                  <td className={tdCls}>
                    {p.voidedAt ? <Badge tone="danger">Anulado</Badge> : <Badge tone="success">Vigente</Badge>}
                  </td>
                  <td className={tdCls + " text-right"}>
                    <a href={`/api/payments/${p.id}/receipt`} target="_blank" rel="noreferrer" className="text-xs font-medium text-emerald-800 hover:underline">
                      PDF
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-3 text-xs text-slate-500">
        Los abonos anulados conservan su registro identificado. Última actualización: {fmtFecha(new Date().toISOString())}.
      </p>
    </div>
  );
}
