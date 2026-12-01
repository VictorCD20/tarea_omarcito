import Link from "next/link";
import { IconStore } from "@/components/icons";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-stone-100 px-4">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200/80 bg-white p-8 text-center shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
        <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600 text-white">
          <IconStore size={20} />
        </span>
        <p className="mt-4 text-xs font-semibold uppercase tracking-widest text-slate-400">404</p>
        <h1 className="mt-1 text-lg font-bold tracking-tight text-slate-900">Página no encontrada</h1>
        <p className="mt-2 text-sm text-pretty text-slate-500">El recurso que buscas no existe o fue movido.</p>
        <Link
          href="/dashboard"
          className="mt-5 inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
        >
          Volver al panel
        </Link>
      </div>
    </main>
  );
}
