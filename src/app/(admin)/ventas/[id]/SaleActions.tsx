"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatMXN, mxnToCents } from "@/lib/money";
import { Modal, Field, inputCls, btnPrimary, btnSecondary, btnDanger } from "@/components/ui";
import { IconCoins, IconAlert } from "@/components/icons";
import { apiFetch } from "@/lib/api-client";
import { useToast } from "@/components/toast";

type Props =
  | { mode: "manage"; saleId: string; status: string; balanceCents: number }
  | { mode: "void"; saleId: string; paymentId: string };

export function SaleActions(props: Props) {
  const router = useRouter();
  const [modal, setModal] = useState<"abono" | "cancel" | "void" | null>(null);
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  function open(m: "abono" | "cancel" | "void") {
    setAmount(""); setReason(""); setError(null);
    setModal(m);
  }

  async function post(url: string, body: unknown, successMsg: string): Promise<boolean> {
    setLoading(true); setError(null);
    const res = await apiFetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setLoading(false);
    if (!res.ok) {
      const b = await res.json().catch(() => null);
      setError(b?.error?.message ?? "La operación no se pudo completar.");
      return false;
    }
    setModal(null);
    toast(successMsg);
    router.refresh();
    return true;
  }

  if (props.mode === "void") {
    return (
      <>
        <button onClick={() => open("void")} className="text-xs font-medium text-red-600 hover:underline">
          Anular
        </button>
        {modal === "void" && (
          <Modal title="Anular abono" onClose={() => setModal(null)}>
            <p className="mb-4 text-sm text-slate-700">
              El movimiento se conservará marcado como anulado y el saldo se recalculará sin ese importe.
            </p>
            <form onSubmit={(e) => { e.preventDefault(); post(`/api/payments/${props.paymentId}/void`, { reason }, "Abono anulado."); }} className="space-y-4">
              <Field label="Motivo de la anulación *">
                <input className={inputCls} value={reason} onChange={(e) => setReason(e.target.value)} required minLength={3} maxLength={300} />
              </Field>
              {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setModal(null)} className={btnSecondary}>Cancelar</button>
                <button type="submit" disabled={loading} className={btnDanger}>{loading ? "Anulando…" : "Anular abono"}</button>
              </div>
            </form>
          </Modal>
        )}
      </>
    );
  }

  const { status, balanceCents, saleId } = props;
  if (status === "CANCELADA") return null;

  return (
    <div className="flex flex-wrap gap-2">
      <button onClick={() => open("abono")} disabled={balanceCents <= 0} className={btnPrimary}>
        <IconCoins size={15} />
        Registrar abono
      </button>
      <button onClick={() => open("cancel")} className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-50">
        <IconAlert size={15} />
        Cancelar venta
      </button>

      {modal === "abono" && (
        <Modal title="Registrar abono" onClose={() => setModal(null)}>
          <p className="mb-4 text-sm text-slate-700">
            Saldo pendiente: <strong className="tabular-nums">{formatMXN(balanceCents)}</strong>
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const cents = mxnToCents(amount);
              if (cents === null) return setError("Escribe un monto válido mayor a cero.");
              if (cents > balanceCents) return setError("El abono no puede ser mayor al saldo pendiente.");
              post(`/api/sales/${saleId}/payments`, { amountCents: cents }, "Abono registrado.");
            }}
            className="space-y-4"
          >
            <Field label="Importe del abono (MXN) *">
              <input className={inputCls} value={amount} onChange={(e) => setAmount(e.target.value)} required inputMode="decimal" placeholder="0.00" autoFocus />
            </Field>
            {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setModal(null)} className={btnSecondary}>Cancelar</button>
              <button type="submit" disabled={loading} className={btnPrimary}>{loading ? "Registrando…" : "Registrar"}</button>
            </div>
          </form>
        </Modal>
      )}

      {modal === "cancel" && (
        <Modal title="Cancelar venta" onClose={() => setModal(null)}>
          <p className="mb-4 text-sm text-slate-700">
            La cancelación es administrativa: se conservan artículos y pagos como historial, se bloquean abonos futuros y el saldo deja de contar para cobranza. No simula devolución bancaria.
          </p>
          <form onSubmit={(e) => { e.preventDefault(); post(`/api/sales/${saleId}/cancel`, { reason }, "Venta cancelada."); }} className="space-y-4">
            <Field label="Motivo de la cancelación *">
              <input className={inputCls} value={reason} onChange={(e) => setReason(e.target.value)} required minLength={3} maxLength={300} />
            </Field>
            {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setModal(null)} className={btnSecondary}>Volver</button>
              <button type="submit" disabled={loading} className={btnDanger}>{loading ? "Cancelando…" : "Cancelar venta"}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
