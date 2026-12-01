"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { Customer } from "@/types/domain";
import { Modal, Field, Badge, EmptyState, inputCls, btnPrimary, btnSecondary, btnDanger, thCls, tdCls } from "@/components/ui";
import { IconSearch, IconPlus, IconUsers } from "@/components/icons";
import { apiFetch } from "@/lib/api-client";
import { useToast } from "@/components/toast";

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
  const toast = useToast();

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
    const res = await apiFetch(isEdit ? `/api/customers/${modal.customer.id}` : "/api/customers", {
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
    toast(isEdit ? "Cliente actualizado." : "Cliente registrado.");
    router.refresh();
  }

  async function deactivate() {
    if (!modal || modal.mode !== "deactivate") return;
    setLoading(true); setFormError(null);
    const res = await apiFetch(`/api/customers/${modal.customer.id}/deactivate`, { method: "POST" });
    setLoading(false);
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      setFormError(body?.error?.message ?? "No se pudo desactivar.");
      return;
    }
    setModal(null);
    toast("Cliente desactivado.");
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <form onSubmit={doSearch} className="relative flex gap-2">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
            <IconSearch size={15} />
          </span>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre o teléfono…"
            aria-label="Buscar clientes"
            className={inputCls + " w-64 pl-9"}
          />
          <button type="submit" className={btnSecondary}>Buscar</button>
        </form>
        <button onClick={openNew} className={btnPrimary + " ml-auto"}>
          <IconPlus size={15} />
          Nuevo cliente
        </button>
      </div>

      {customers.length === 0 ? (
        <EmptyState icon={<IconUsers size={20} />} title="No se encontraron clientes" hint="Prueba con otro nombre o teléfono, o registra uno nuevo." />
      ) : (
        <>
        <div className="space-y-2 md:hidden">
          {customers.map((c) => (
            <div key={c.id} className="rounded-2xl border border-slate-200/80 bg-white px-4 py-3 shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <Link href={`/clientes/${c.id}`} className="block truncate text-sm font-medium text-emerald-800 hover:underline">{c.name}</Link>
                  <p className="text-xs tabular-nums text-slate-500">{c.phone}</p>
                  {c.email && <p className="truncate text-xs text-slate-500">{c.email}</p>}
                </div>
                {c.active ? <Badge tone="success">Activo</Badge> : <Badge>Inactivo</Badge>}
              </div>
              <div className="mt-2 flex items-center justify-end gap-3 border-t border-slate-100 pt-2">
                <button onClick={() => openEdit(c)} className="text-xs font-medium text-emerald-800 hover:underline">Editar</button>
                {c.active && (
                  <button onClick={() => { setFormError(null); setModal({ mode: "deactivate", customer: c }); }} className="text-xs font-medium text-red-600 hover:underline">
                    Desactivar
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
        <div className="hidden overflow-x-auto rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.05)] md:block">
          <table className="w-full">
            <thead className="border-b border-slate-200 bg-slate-50/80">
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
                <tr key={c.id} className="transition-colors hover:bg-emerald-50/40">
                  <td className={tdCls + " whitespace-nowrap"}>
                    <Link href={`/clientes/${c.id}`} className="font-medium text-emerald-800 hover:underline">{c.name}</Link>
                  </td>
                  <td className={tdCls}>{c.phone}</td>
                  <td className={tdCls}>{c.email ?? "—"}</td>
                  <td className={tdCls}>
                    {c.active ? <Badge tone="success">Activo</Badge> : <Badge>Inactivo</Badge>}
                  </td>
                  <td className={tdCls + " whitespace-nowrap text-right"}>
                    <button onClick={() => openEdit(c)} className="mr-3 text-sm font-medium text-emerald-800 hover:underline">Editar</button>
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
        </>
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
