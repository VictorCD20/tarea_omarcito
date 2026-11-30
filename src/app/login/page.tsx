import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/session";
import { LoginForm } from "./LoginForm";
import { IconStore } from "@/components/icons";

export const runtime = "nodejs";

export default async function LoginPage() {
  const user = await getSessionUser();
  if (user) redirect("/dashboard");

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-900/5">
          <div className="bg-ink-950 px-8 py-7">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-[0_2px_10px_rgba(16,185,129,0.4)]">
                <IconStore size={22} />
              </span>
              <div>
                <h1 className="text-lg font-bold tracking-tight text-white">Demo Comercial</h1>
                <p className="text-xs text-slate-400">Gestión de clientes, ventas y abonos</p>
              </div>
            </div>
            <p className="mt-4 inline-block rounded-full bg-amber-400/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-widest text-amber-400 ring-1 ring-inset ring-amber-400/30">
              DEMO — datos ficticios
            </p>
          </div>
          <div className="p-8">
            <h2 className="mb-5 text-base font-semibold text-slate-900">Iniciar sesión</h2>
            <LoginForm />
            <p className="mt-6 rounded-lg bg-slate-50 px-3 py-2 text-center text-xs text-slate-500">
              Acceso demostrativo: <span className="font-medium text-slate-700">admin@example.test</span>
            </p>
          </div>
        </div>
        <p className="mt-6 text-center text-xs text-slate-400">Proyecto académico — Formulación de Proyectos de TI</p>
      </div>
    </main>
  );
}
