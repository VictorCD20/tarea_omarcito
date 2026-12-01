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
        <Card className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b border-slate-200 bg-slate-50/80">
              <tr>
                <th className={thCls}>Venta</th>
                <th className={thCls}>Fecha</th>
                <th className={thCls}>Cliente</th>
                <th className={thCls}>Total</th>
                <th className={thCls}>Estado</th>
                <th className={thCls}><span className="sr-only">Comprobantes</span></th>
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
                  <td className={tdCls + " whitespace-nowrap text-right"}>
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
      )}
      <p className="mt-3 text-xs text-slate-500">
        Los comprobantes de cada abono se generan desde el historial de pagos de la venta o desde la sección Abonos.
      </p>
    </div>
  );
}
