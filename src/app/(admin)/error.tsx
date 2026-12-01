"use client";

import { useEffect } from "react";
import Link from "next/link";
import { btnPrimary, btnSecondary } from "@/components/ui";

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-slate-200/80 bg-white p-8 text-center shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
      <p className="text-xs font-semibold uppercase tracking-widest text-red-500">Error</p>
      <h1 className="mt-2 text-lg font-bold tracking-tight text-slate-900">Algo salió mal</h1>
      <p className="mt-2 text-sm text-pretty text-slate-500">
        Ocurrió un error al cargar esta sección. Puedes reintentar o volver al panel.
      </p>
      {error.digest && <p className="mt-2 font-mono text-xs text-slate-400">Folio: {error.digest}</p>}
      <div className="mt-5 flex items-center justify-center gap-2">
        <button onClick={reset} className={btnPrimary}>Reintentar</button>
        <Link href="/dashboard" className={btnSecondary}>Ir al panel</Link>
      </div>
    </div>
  );
}
