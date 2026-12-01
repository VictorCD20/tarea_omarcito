import Link from "next/link";
import { listSales } from "@/data/repositories/sales";
import { formatMXN } from "@/lib/money";
import { PageHeader, Card, EmptyState, btnSecondary, thCls, tdCls } from "@/components/ui";
import { IconReceipt } from "@/components/icons";
import { statusBadge, fmtFecha, VentasFolio } from "../ventas/ui-bits";

export const runtime = "nodejs";

export default async function ComprobantesPage() {
  const sales = listSales();
  return (
    <div>
      <PageHeader
        title="Comprobantes"
        description="Generación de comprobantes PDF no fiscales a partir de los registros persistidos. Las ventas canceladas y los abonos anulados se identifican en el documento."
      />
      {sales.length === 0 ? (
        <EmptyState icon={<IconReceipt size={20} />} title="Sin ventas" hint="Los comprobantes se generan desde las ventas registradas." />
      ) : (
        <>
        <div className="space-y-2 md:hidden">
          {sales.map((s) => (
            <div key={s.id} className="rounded-2xl border border-slate-200/80 bg-white px-4 py-3 shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <Link href={`/ventas/${s.id}`} className="text-sm font-medium text-emerald-800 hover:underline">
                    Venta <VentasFolio id={s.id} />
                  </Link>
                  <p className="truncate text-xs text-slate-500">{s.customerName}</p>
                </div>
                {statusBadge(s.status)}
              </div>
              <div className="mt-2 flex items-end justify-between gap-2">
                <div>
                  <p className="text-base font-bold tabular-nums text-slate-900">{formatMXN(s.totalCents)}</p>
                  <p className="text-xs text-slate-500">{fmtFecha(s.createdAt)}</p>
                </div>
                <a href={`/api/sales/${s.id}/receipt`} target="_blank" rel="noreferrer" className={btnSecondary + " shrink-0 !px-3 !py-1.5 text-xs"}>
                  <IconReceipt size={13} />
                  PDF de venta
                </a>
              </div>
            </div>
          ))}
        </div>
        <Card className="hidden overflow-x-auto md:block">
          <table className="w-full">
            <thead className="border-b border-slate-200 bg-slate-50/80">
              <tr>
                <th className={thCls}>Venta</th>
                <th className={thCls}>Fecha</th>
                <th className={thCls}>Cliente</th>
                <th className={thCls}>Total</th>
                <th className={thCls}>Estado</th>
                <th className={thCls + " w-px"}><span className="sr-only">Comprobantes</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sales.map((s) => (
                <tr key={s.id} className="transition-colors hover:bg-emerald-50/40">
                  <td className={tdCls + " whitespace-nowrap"}>
                    <Link href={`/ventas/${s.id}`} className="font-medium text-emerald-800 hover:underline">
                      <VentasFolio id={s.id} />
                    </Link>
                  </td>
                  <td className={tdCls + " whitespace-nowrap"}>{fmtFecha(s.createdAt)}</td>
                  <td className={tdCls + " whitespace-nowrap"}>{s.customerName}</td>
                  <td className={tdCls}>{formatMXN(s.totalCents)}</td>
                  <td className={tdCls}>{statusBadge(s.status)}</td>
                  <td className={tdCls + " w-px whitespace-nowrap text-right"}>
                    <a href={`/api/sales/${s.id}/receipt`} target="_blank" rel="noreferrer" className={btnSecondary + " !px-3 !py-1.5 text-xs"}>
                      <IconReceipt size={13} />
                      PDF de venta
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        </>
      )}
      <p className="mt-3 text-xs text-slate-500">
        Los comprobantes de cada abono se generan desde el historial de pagos de la venta o desde la sección Abonos.
      </p>
    </div>
  );
}
