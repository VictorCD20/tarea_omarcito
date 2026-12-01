import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/session";
import { AdminNav } from "./AdminNav";
import { LogoutButton } from "./LogoutButton";
import { IconStore } from "@/components/icons";
import { ToastProvider } from "@/components/toast";

export const runtime = "nodejs";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const initials = user.name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-60 shrink-0 flex-col bg-ink-950 md:sticky md:top-0 md:h-screen md:flex">
        <div className="flex items-center gap-3 px-4 pb-5 pt-6">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-[0_2px_8px_rgba(16,185,129,0.35)]">
            <IconStore size={20} />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-white">Demo Comercial</p>
            <p className="text-[10px] font-semibold uppercase tracking-widest text-amber-400">DEMO — datos ficticios</p>
          </div>
        </div>
        <AdminNav variant="sidebar" />
        <div className="border-t border-white/10 p-3">
          <div className="flex items-center gap-3 px-1 py-1">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-800 text-xs font-bold text-emerald-100">
              {initials}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium text-slate-200">{user.name}</p>
              <p className="truncate text-[11px] text-slate-500">Administrador</p>
            </div>
          </div>
          <LogoutButton variant="sidebar" />
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-3 md:hidden">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white">
              <IconStore size={16} />
            </span>
            <p className="text-sm font-bold text-slate-900">
              Demo Comercial <span className="ml-1 text-[10px] font-semibold uppercase tracking-wide text-amber-600">DEMO</span>
            </p>
          </div>
          <LogoutButton variant="topbar" />
        </header>
        <AdminNav variant="mobile" />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-24 pt-6 md:px-8 md:pb-8 md:pt-8">
          <ToastProvider>{children}</ToastProvider>
        </main>
      </div>
    </div>
  );
}
