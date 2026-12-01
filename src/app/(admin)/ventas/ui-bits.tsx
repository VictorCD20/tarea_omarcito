import type { SaleSummary } from "@/types/domain";
import { Badge } from "@/components/ui";

export function statusBadge(status: SaleSummary["status"]) {
  if (status === "PAGADA") return <Badge tone="success">Pagada</Badge>;
  if (status === "CANCELADA") return <Badge tone="danger">Cancelada</Badge>;
  return <Badge tone="warn">Pendiente</Badge>;
}

export function fmtFecha(iso: string): string {
  return new Date(iso).toLocaleDateString("es-MX", { timeZone: "America/Merida", day: "2-digit", month: "short", year: "numeric" });
}

export function VentasFolio({ id }: { id: string }) {
  return <span className="font-mono text-xs text-slate-500">#{id.slice(0, 8)}</span>;
}
