"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Product } from "@/types/domain";
import { formatMXN } from "@/lib/money";
import { Modal, Field, inputCls, btnPrimary, btnSecondary, btnDanger, thCls, tdCls } from "@/components/ui";

export function ProductsTable({ products, initialSearch }: { products: Product[]; initialSearch: string }) {
  const router = useRouter();
  const [search, setSearch] = useState(initialSearch);
  const [modal, setModal] = useState<{ mode: "new" } | { mode: "edit"; product: Product } | { mode: "deactivate"; product: Product } | null>(null);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function openNew() {
    setName(""); setPrice(""); setDescription(""); setErrors({}); setFormError(null);
    setModal({ mode: "new" });
  }
  function openEdit(p: Product) {
    setName(p.name); setPrice((p.priceCents / 100).toFixed(2)); setDescription(p.description ?? ""); setErrors({}); setFormError(null);
    setModal({ mode: "edit", product: p });
  }

  function doSearch(e: React.FormEvent) {
    e.preventDefault();
    router.push(search.trim() ? `/productos?search=${encodeURIComponent(search.trim())}` : "/productos");
    router.refresh();
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!modal || modal.mode === "deactivate") return;
    const priceCents = Math.round(Number(price) * 100);
    if (!Number.isFinite(priceCents) || priceCents <= 0) {
      setErrors({ priceCents: "Ingresa un precio válido mayor a cero." });
      return;
    }
    setLoading(true); setErrors({}); setFormError(null);
    const isEdit = modal.mode === "edit";
    const res = await fetch(isEdit ? `/api/products/${modal.product.id}` : "/api/products", {
      method: isEdit ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, priceCents, description }),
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
    const res = await fetch(`/api/products/${modal.product.id}/deactivate`, { method: "POST" });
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
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar por nombre…" aria-label="Buscar productos" className={inputCls + " w-64"} />
          <button type="submit" className={btnSecondary}>Buscar</button>
        </form>
        <button onClick={openNew} className={btnPrimary + " ml-auto"}>+ Nuevo producto</button>
      </div>

      {products.length === 0 ? (
        <p className="rounded-xl border border-slate-200 bg-white px-4 py-8 text-center text-sm text-slate-500">No se encontraron productos.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full">
            <thead className="border-b border-slate-200 bg-slate-50">
              <tr>
                <th className={thCls}>Nombre</th>
                <th className={thCls}>Precio</th>
                <th className={thCls}>Descripción</th>
                <th className={thCls}>Estado</th>
                <th className={thCls}><span className="sr-only">Acciones</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {products.map((p) => (
                <tr key={p.id}>
                  <td className={tdCls + " font-medium"}>{p.name}</td>
                  <td className={tdCls}>{formatMXN(p.priceCents)}</td>
                  <td className={tdCls + " max-w-xs truncate"}>{p.description ?? "—"}</td>
                  <td className={tdCls}>
                    {p.active ? (
                      <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800">Activo</span>
                    ) : (
                      <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-medium text-slate-600">Inactivo</span>
                    )}
                  </td>
                  <td className={tdCls + " whitespace-nowrap text-right"}>
                    <button onClick={() => openEdit(p)} className="mr-2 text-sm font-medium text-sky-700 hover:underline">Editar</button>
                    {p.active && (
                      <button onClick={() => { setFormError(null); setModal({ mode: "deactivate", product: p }); }} className="text-sm font-medium text-red-600 hover:underline">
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
        <Modal title={modal.mode === "new" ? "Nuevo producto" : "Editar producto"} onClose={() => setModal(null)}>
          <form onSubmit={submit} className="space-y-4">
            <Field label="Nombre *" error={errors.name}>
              <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} />
            </Field>
            <Field label="Precio (MXN) *" error={errors.priceCents}>
              <input className={inputCls} value={price} onChange={(e) => setPrice(e.target.value)} required inputMode="decimal" placeholder="0.00" />
            </Field>
            <Field label="Descripción (opcional)" error={errors.description}>
              <textarea className={inputCls} value={description} onChange={(e) => setDescription(e.target.value)} rows={2} maxLength={500} />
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
        <Modal title="Desactivar producto" onClose={() => setModal(null)}>
          <p className="mb-4 text-sm text-slate-700">
            ¿Desactivar <strong>{modal.product.name}</strong>? No podrá venderse en adelante, pero las ventas históricas conservan su precio.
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
