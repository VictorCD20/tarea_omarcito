import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/session";
import { LoginForm } from "./LoginForm";

export const runtime = "nodejs";

export default async function LoginPage() {
  const user = await getSessionUser();
  if (user) redirect("/dashboard");

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <p className="mb-1 text-center text-xs font-semibold uppercase tracking-wide text-amber-600">
          DEMO — datos ficticios
        </p>
        <h1 className="mb-6 text-center text-xl font-bold">Demo Comercial</h1>
        <LoginForm />
        <p className="mt-6 text-center text-xs text-slate-500">
          Acceso demostrativo: admin@example.test
        </p>
      </div>
    </main>
  );
}
