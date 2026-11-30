"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconDashboard, IconUsers, IconPackage, IconCart, IconCoins, IconReceipt } from "@/components/icons";

const items = [
  { href: "/dashboard", label: "Panel", icon: IconDashboard },
  { href: "/clientes", label: "Clientes", icon: IconUsers },
  { href: "/productos", label: "Productos", icon: IconPackage },
  { href: "/ventas", label: "Ventas", icon: IconCart, soon: true },
  { href: "/abonos", label: "Abonos", icon: IconCoins, soon: true },
  { href: "/comprobantes", label: "Comprobantes", icon: IconReceipt, soon: true },
];

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + "/");
}

export function AdminNav({ variant }: { variant: "sidebar" | "mobile" }) {
  const pathname = usePathname();

  if (variant === "mobile") {
    return (
      <nav className="flex gap-1 overflow-x-auto border-b border-slate-200 bg-white px-2 py-1.5 md:hidden" aria-label="Navegación móvil">
        {items.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                active ? "bg-emerald-50 text-emerald-800" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <item.icon size={16} />
              {item.label}
              {item.soon && <span className="text-[10px] font-medium uppercase text-slate-400">· pronto</span>}
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4" aria-label="Navegación principal">
      {items.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
              active ? "bg-white/10 text-white shadow-[inset_2px_0_0_#34d399]" : "text-slate-400 hover:bg-white/5 hover:text-slate-100"
            }`}
          >
            <item.icon size={18} className={active ? "text-emerald-400" : undefined} />
            {item.label}
            {item.soon && (
              <span className="ml-auto rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                pronto
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
