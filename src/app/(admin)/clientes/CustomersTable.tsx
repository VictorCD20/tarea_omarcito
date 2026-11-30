"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { Customer } from "@/types/domain";
import { Modal, Field, inputCls, btnPrimary, btnSecondary, btnDanger, thCls, tdCls } from "@/components/ui";

type Errors = Record<string, string>;

export function CustomersTable({ customers, initialSearch }: { customers: Customer[]; initialSearch: string }) {
  const router = useRouter();
  const [search, setSearch] = useState(initialSearch);
  const [modal, setModal] = useState<{ mode: "new" } | { mode: "edit"; customer: Customer } | { mode: "deactivate"; customer: Customer } | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function openNew() {
    setName(""); setPhone(""); setEmail(""); setErrors({}); setFormError(null);
    setModal({ mode: "new" });
  }
  function openEdit(c: Customer) {
    setName(c.name); setPhone(c.phone); setEmail(c.email ?? ""); setErrors({}); setFormError(null);
    setModal({ mode: "edit", customer: c });
  }

  function doSearch(e: React.FormEvent) {
    e.preventDefault();
    router.push(search.trim() ? `/clientes?search=${encodeURIComponent(search.trim())}` : "/clientes");
    router.refresh();
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!modal || modal.mode === "deactivate") return;
    setLoading(true); setErrors({}); setFormError(null);
    const isEdit = modal.mode === "edit";
    const res = await fetch(isEdit ? `/api/customers/${modal.customer.id}` : "/api/customers", {
      method: isEdit ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, phone, email }),
    });
    setLoading(false);
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      setErrors(body?.error?.fields ?? {});
      setFormError(body?.error?.message ?? "No se pudo guardar.");
      return;
    }
    setModal(null);
    router.refresh();
  }

  async function deactivate() {
    if (!modal || modal.mode !== "deactivate") return;
    setLoading(true); setFormError(null);
    const res = await fetch(`/api/customers/${modal.customer.id}/deactivate`, { method: "POST" });
    setLoading(false);
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      setFormError(body?.error?.message ?? "No se pudo desactivar.");
      return;
    }
    setModal(null);
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <form onSubmit={doSearch} className="flex gap-2">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre o teléfono…"
            aria-label="Buscar clientes"
            className={inputCls + " w-64"}
          />
          <button type="submit" className={btnSecondary}>Buscar</button>
        </form>
        <button onClick={openNew} className={btnPrimary + " ml-auto"}>+ Nuevo cliente</button>
      </div>

      {customers.length === 0 ? (
        <p className="rounded-xl border border-slate-200 bg-white px-4 py-8 text-center text-sm text-slate-500">
          No se encontraron clientes.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full">
            <thead className="border-b border-slate-200 bg-slate-50">
              <tr>
                <th className={thCls}>Nombre</th>
                <th className={thCls}>Teléfono</th>
                <th className={thCls}>Correo</th>
                <th className={thCls}>Estado</th>
                <th className={thCls}><span className="sr-only">Acciones</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {customers.map((c) => (
                <tr key={c.id}>
                  <td className={tdCls}>
                    <Link href={`/clientes/${c.id}`} className="font-medium text-sky-700 hover:underline">{c.name}</Link>
                  </td>
                  <td className={tdCls}>{c.phone}</td>
                  <td className={tdCls}>{c.email ?? "—"}</td>
                  <td className={tdCls}>
                    {c.active ? (
                      <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800">Activo</span>
                    ) : (
                      <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-medium text-slate-600">Inactivo</span>
                    )}
                  </td>
                  <td className={tdCls + " whitespace-nowrap text-right"}>
                    <button onClick={() => openEdit(c)} className="mr-2 text-sm font-medium text-sky-700 hover:underline">Editar</button>
                    {c.active && (
                      <button onClick={() => { setFormError(null); setModal({ mode: "deactivate", customer: c }); }} className="text-sm font-medium text-red-600 hover:underline">
                        Desactivar
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modal && modal.mode !== "deactivate" && (
        <Modal title={modal.mode === "new" ? "Nuevo cliente" : "Editar cliente"} onClose={() => setModal(null)}>
          <form onSubmit={submit} className="space-y-4">
            <Field label="Nombre *" error={errors.name}>
              <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} />
            </Field>
            <Field label="Teléfono (10 dígitos) *" error={errors.phone}>
              <input className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} required inputMode="tel" />
            </Field>
            <Field label="Correo (opcional)" error={errors.email}>
              <input className={inputCls} type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </Field>
            {formError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setModal(null)} className={btnSecondary}>Cancelar</button>
              <button type="submit" disabled={loading} className={btnPrimary}>{loading ? "Guardando…" : "Guardar"}</button>
            </div>
          </form>
        </Modal>
      )}

      {modal && modal.mode === "deactivate" && (
        <Modal title="Desactivar cliente" onClose={() => setModal(null)}>
          <p className="mb-4 text-sm text-slate-700">
            ¿Desactivar a <strong>{modal.customer.name}</strong>? No podrá registrar nuevas ventas, pero su historial se conserva.
          </p>
          {formError && <p role="alert" className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}
          <div className="flex justify-end gap-2">
            <button onClick={() => setModal(null)} className={btnSecondary}>Cancelar</button>
            <button onClick={deactivate} disabled={loading} className={btnDanger}>{loading ? "Desactivando…" : "Desactivar"}</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
