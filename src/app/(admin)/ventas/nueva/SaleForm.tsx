"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { Customer, Product } from "@/types/domain";
import { formatMXN, mxnToCents } from "@/lib/money";
import { Card, Field, inputCls, btnPrimary, btnSecondary } from "@/components/ui";
import { IconPlus, IconX } from "@/components/icons";
import { apiFetch } from "@/lib/api-client";
import { useToast } from "@/components/toast";

type Line = { productId: string; quantity: string };

export function SaleForm({ customers, products }: { customers: Customer[]; products: Product[] }) {
  const router = useRouter();
  const [customerId, setCustomerId] = useState("");
  const [lines, setLines] = useState<Line[]>([{ productId: "", quantity: "1" }]);
  const [initialPayment, setInitialPayment] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  const priceOf = useMemo(() => new Map(products.map((p) => [p.id, p.priceCents])), [products]);

  const totalCents = lines.reduce((acc, l) => {
    const qty = parseInt(l.quantity, 10);
    const price = priceOf.get(l.productId) ?? 0;
    return acc + (Number.isInteger(qty) && qty > 0 ? price * qty : 0);
  }, 0);
  const initialCents = initialPayment.trim() ? mxnToCents(initialPayment) ?? null : 0;

  function setLine(i: number, patch: Partial<Line>) {
    setLines((ls) => ls.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  }
  function addLine() {
    setLines((ls) => [...ls, { productId: "", quantity: "1" }]);
  }
  function removeLine(i: number) {
    setLines((ls) => ls.filter((_, j) => j !== i));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setErrors({});
    if (!customerId) return setFormError("Selecciona un cliente.");
    const items = lines
      .filter((l) => l.productId)
      .map((l) => ({ productId: l.productId, quantity: parseInt(l.quantity, 10) }));
    if (items.length === 0) return setFormError("Agrega al menos un producto.");
    if (items.some((i) => !Number.isInteger(i.quantity) || i.quantity <= 0)) return setFormError("Las cantidades deben ser enteros positivos.");
    if (initialCents === null) return setFormError("El pago inicial debe ser un monto válido.");
    if (initialCents > totalCents) return setFormError("El pago inicial no puede ser mayor al total.");

    setLoading(true);
    const res = await apiFetch("/api/sales", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ customerId, items, initialPaymentCents: initialCents }),
    });
    setLoading(false);
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      setErrors(body?.error?.fields ?? {});
      setFormError(body?.error?.message ?? "No se pudo registrar la venta.");
      return;
    }
    const body = await res.json();
    toast("Venta registrada.");
    router.push(`/ventas/${body.data.id}`);
    router.refresh();
  }

  return (
    <form onSubmit={submit}>
      <Card className="space-y-5 p-6">
        <Field label="Cliente *" error={errors.customerId}>
          <select className={inputCls} value={customerId} onChange={(e) => setCustomerId(e.target.value)} required>
            <option value="">Selecciona un cliente…</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </Field>

        <Field label="Productos *" error={errors.items}>
          <div className="space-y-2">
            {lines.map((l, i) => {
              const price = priceOf.get(l.productId);
              const qty = parseInt(l.quantity, 10);
              const lineTotal = price && Number.isInteger(qty) && qty > 0 ? price * qty : null;
              return (
                <div key={i} className="flex items-center gap-2">
                  <select
                    className={inputCls + " flex-1"}
                    value={l.productId}
                    onChange={(e) => setLine(i, { productId: e.target.value })}
                    required
                    aria-label={`Producto ${i + 1}`}
                  >
                    <option value="">Producto…</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id} disabled={lines.some((o, j) => j !== i && o.productId === p.id)}>
                        {p.name} — {formatMXN(p.priceCents)}
                      </option>
                    ))}
                  </select>
                  <div className="w-20 shrink-0">
                    <input
                      type="number"
                      min={1}
                      step={1}
                      className={inputCls}
                      value={l.quantity}
                      onChange={(e) => setLine(i, { quantity: e.target.value })}
                      required
                      aria-label={`Cantidad ${i + 1}`}
                    />
                  </div>
                  <span className="w-24 shrink-0 text-right text-sm font-medium tabular-nums text-slate-700">
                    {lineTotal !== null ? formatMXN(lineTotal) : "—"}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeLine(i)}
                    disabled={lines.length === 1}
                    aria-label="Quitar línea"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-red-600 disabled:opacity-30"
                  >
                    <IconX size={15} />
                  </button>
                </div>
              );
            })}
            <button type="button" onClick={addLine} className={btnSecondary + " !px-3 !py-1.5 text-xs"}>
              <IconPlus size={13} />
              Agregar producto
            </button>
          </div>
        </Field>

        <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
          <span className="text-sm font-medium text-slate-600">Total de la venta</span>
          <span className="text-xl font-bold tabular-nums text-slate-900">{formatMXN(totalCents)}</span>
        </div>

        <Field label="Pago inicial (opcional, en MXN)" error={errors.initialPaymentCents}>
          <input
            className={inputCls + " w-48"}
            value={initialPayment}
            onChange={(e) => setInitialPayment(e.target.value)}
            inputMode="decimal"
            placeholder="0.00"
            aria-label="Pago inicial en pesos"
          />
        </Field>

        {formError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}

        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
          <button type="button" onClick={() => router.push("/ventas")} className={btnSecondary}>Cancelar</button>
          <button type="submit" disabled={loading || totalCents <= 0} className={btnPrimary}>
            {loading ? "Registrando…" : "Registrar venta"}
          </button>
        </div>
      </Card>
    </form>
  );
}
