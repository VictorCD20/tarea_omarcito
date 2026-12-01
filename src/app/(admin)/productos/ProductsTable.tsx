"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Product } from "@/types/domain";
import { formatMXN } from "@/lib/money";
import { Modal, Field, Badge, EmptyState, inputCls, btnPrimary, btnSecondary, btnDanger, thCls, tdCls } from "@/components/ui";
import { IconSearch, IconPlus, IconPackage } from "@/components/icons";
import { apiFetch } from "@/lib/api-client";
import { useToast } from "@/components/toast";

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
  const toast = useToast();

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
    const res = await apiFetch(isEdit ? `/api/products/${modal.product.id}` : "/api/products", {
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
    toast(isEdit ? "Producto actualizado." : "Producto registrado.");
    router.refresh();
  }

  async function deactivate() {
    if (!modal || modal.mode !== "deactivate") return;
    setLoading(true); setFormError(null);
    const res = await apiFetch(`/api/products/${modal.product.id}/deactivate`, { method: "POST" });
    setLoading(false);
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      setFormError(body?.error?.message ?? "No se pudo desactivar.");
      return;
    }
    setModal(null);
    toast("Producto desactivado.");
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <form onSubmit={doSearch} className="relative flex gap-2">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
            <IconSearch size={15} />
          </span>
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar por nombre…" aria-label="Buscar productos" className={inputCls + " w-64 pl-9"} />
          <button type="submit" className={btnSecondary}>Buscar</button>
        </form>
        <button onClick={openNew} className={btnPrimary + " ml-auto"}>
          <IconPlus size={15} />
          Nuevo producto
        </button>
      </div>

      {products.length === 0 ? (
        <EmptyState icon={<IconPackage size={20} />} title="No se encontraron productos" hint="Prueba con otro nombre, o registra un producto nuevo." />
      ) : (
        <>
        <div className="space-y-2 md:hidden">
          {products.map((p) => (
            <div key={p.id} className="rounded-2xl border border-slate-200/80 bg-white px-4 py-3 shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-800">{p.name}</p>
                  {p.description && <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">{p.description}</p>}
                </div>
                {p.active ? <Badge tone="success">Activo</Badge> : <Badge>Inactivo</Badge>}
              </div>
              <div className="mt-2 flex items-center justify-between gap-2">
                <p className="text-base font-bold tabular-nums text-slate-900">{formatMXN(p.priceCents)}</p>
                <div className="flex items-center gap-3">
                  <button onClick={() => openEdit(p)} className="text-xs font-medium text-emerald-800 hover:underline">Editar</button>
                  {p.active && (
                    <button onClick={() => { setFormError(null); setModal({ mode: "deactivate", product: p }); }} className="text-xs font-medium text-red-600 hover:underline">
                      Desactivar
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="hidden overflow-x-auto rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.05)] md:block">
          <table className="w-full">
            <thead className="border-b border-slate-200 bg-slate-50/80">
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
                <tr key={p.id} className="transition-colors hover:bg-emerald-50/40">
                  <td className={tdCls + " whitespace-nowrap font-medium text-slate-800"}>{p.name}</td>
                  <td className={tdCls + " font-semibold text-slate-900"}>{formatMXN(p.priceCents)}</td>
                  <td className={tdCls + " max-w-xs truncate"}>{p.description ?? "—"}</td>
                  <td className={tdCls}>
                    {p.active ? <Badge tone="success">Activo</Badge> : <Badge>Inactivo</Badge>}
                  </td>
                  <td className={tdCls + " whitespace-nowrap text-right"}>
                    <button onClick={() => openEdit(p)} className="mr-3 text-sm font-medium text-emerald-800 hover:underline">Editar</button>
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
        </>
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
