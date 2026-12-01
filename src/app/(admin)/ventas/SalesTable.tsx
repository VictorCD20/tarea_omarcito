"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { SaleSummary, Customer } from "@/types/domain";
import { formatMXN } from "@/lib/money";
import { EmptyState, inputCls, thCls, tdCls } from "@/components/ui";
import { IconCart } from "@/components/icons";
import { statusBadge, fmtFecha, VentasFolio } from "./ui-bits";

export function SalesTable({
  sales,
  customers,
  initialStatus,
  initialCustomer,
}: {
  sales: SaleSummary[];
  customers: Customer[];
  initialStatus: string;
  initialCustomer: string;
}) {
  const router = useRouter();
  const [status, setStatus] = useState(initialStatus);
  const [customerId, setCustomerId] = useState(initialCustomer);

  function applyFilters(nextStatus: string, nextCustomer: string) {
    const params = new URLSearchParams();
    if (nextStatus) params.set("status", nextStatus);
    if (nextCustomer) params.set("cliente", nextCustomer);
    router.push(params.size ? `/ventas?${params}` : "/ventas");
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={status}
          onChange={(e) => { setStatus(e.target.value); applyFilters(e.target.value, customerId); }}
          className={inputCls + " w-44"}
          aria-label="Filtrar por estado"
        >
          <option value="">Todos los estados</option>
          <option value="pendiente">Pendientes</option>
          <option value="pagada">Pagadas</option>
          <option value="cancelada">Canceladas</option>
        </select>
        <select
          value={customerId}
          onChange={(e) => { setCustomerId(e.target.value); applyFilters(status, e.target.value); }}
          className={inputCls + " w-56"}
          aria-label="Filtrar por cliente"
        >
          <option value="">Todos los clientes</option>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

      {sales.length === 0 ? (
        <EmptyState icon={<IconCart size={20} />} title="No hay ventas con esos filtros" hint="Registra una nueva venta o ajusta los filtros." />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
          <table className="w-full">
            <thead className="border-b border-slate-200 bg-slate-50/80">
              <tr>
                <th className={thCls}>Folio</th>
                <th className={thCls}>Fecha</th>
                <th className={thCls}>Cliente</th>
                <th className={thCls}>Total</th>
                <th className={thCls}>Pagado</th>
                <th className={thCls}>Saldo</th>
                <th className={thCls}>Estado</th>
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
                  <td className={tdCls}>{formatMXN(s.paidCents)}</td>
                  <td className={tdCls + ` font-semibold ${s.balanceCents > 0 ? "text-red-600" : "text-emerald-700"}`}>
                    {s.status === "CANCELADA" ? "—" : formatMXN(s.balanceCents)}
                  </td>
                  <td className={tdCls}>{statusBadge(s.status)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
