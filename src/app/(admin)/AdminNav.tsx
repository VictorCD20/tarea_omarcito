"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconDashboard, IconUsers, IconPackage, IconCart, IconCoins, IconReceipt } from "@/components/icons";

const items: { href: string; label: string; icon: typeof IconDashboard; soon?: boolean }[] = [
  { href: "/dashboard", label: "Panel", icon: IconDashboard },
  { href: "/clientes", label: "Clientes", icon: IconUsers },
  { href: "/productos", label: "Productos", icon: IconPackage },
  { href: "/ventas", label: "Ventas", icon: IconCart },
  { href: "/abonos", label: "Abonos", icon: IconCoins },
  { href: "/comprobantes", label: "Comprobantes", icon: IconReceipt },
];

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + "/");
}

export function AdminNav({ variant }: { variant: "sidebar" | "mobile" }) {
  const pathname = usePathname();

  if (variant === "mobile") {
    return (
      <nav
        className="fixed inset-x-0 bottom-0 z-40 flex items-stretch justify-around border-t border-slate-200 bg-white/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
        aria-label="Navegación móvil"
      >
        {items.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-label={item.label}
              aria-current={active ? "page" : undefined}
              title={item.soon ? `${item.label} — próximamente` : item.label}
              className={`relative flex h-14 w-full items-center justify-center transition-colors ${
                active ? "text-emerald-700" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              {active && <span className="absolute inset-x-2 top-0 h-0.5 rounded-full bg-emerald-600" aria-hidden="true" />}
              <item.icon size={22} />
              {item.soon && <span className="absolute right-3 top-2.5 h-1.5 w-1.5 rounded-full bg-slate-300" aria-hidden="true" />}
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
