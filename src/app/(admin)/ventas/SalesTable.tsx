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
        <>
        <div className="space-y-2 md:hidden">
          {sales.map((s) => (
            <Link key={s.id} href={`/ventas/${s.id}`} className="block rounded-2xl border border-slate-200/80 bg-white px-4 py-3 shadow-[0_1px_3px_rgba(15,23,42,0.05)] transition-colors active:bg-emerald-50/40">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-emerald-800">Venta <VentasFolio id={s.id} /></p>
                  <p className="truncate text-xs text-slate-500">{s.customerName} · {fmtFecha(s.createdAt)}</p>
                </div>
                {statusBadge(s.status)}
              </div>
              <div className="mt-2 flex items-end justify-between gap-2 text-xs">
                <div>
                  <span className="text-slate-400">Total </span>
                  <span className="font-semibold tabular-nums text-slate-800">{formatMXN(s.totalCents)}</span>
                  <span className="ml-3 text-slate-400">Pagado </span>
                  <span className="font-semibold tabular-nums text-emerald-700">{formatMXN(s.paidCents)}</span>
                </div>
                <span className={`font-bold tabular-nums ${s.balanceCents > 0 && s.status !== "CANCELADA" ? "text-red-600" : "text-slate-500"}`}>
                  {s.status === "CANCELADA" ? "—" : `Saldo ${formatMXN(s.balanceCents)}`}
                </span>
              </div>
            </Link>
          ))}
        </div>
        <div className="hidden overflow-x-auto rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.05)] md:block">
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
        </>
      )}
    </div>
  );
}
