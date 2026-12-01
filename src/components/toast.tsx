"use client";

import { createContext, useCallback, useContext, useRef, useState } from "react";
import { IconCheck } from "./icons";

type ToastItem = { id: number; text: string };
const ToastCtx = createContext<(text: string) => void>(() => {});

/** Muestra una confirmación breve tras una operación exitosa. */
export function useToast() {
  return useContext(ToastCtx);
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(0);

  const push = useCallback((text: string) => {
    const id = ++nextId.current;
    setToasts((t) => [...t, { id, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2800);
  }, []);

  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed bottom-20 right-4 z-[60] flex flex-col items-end gap-2 md:bottom-6 md:right-6">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto flex items-center gap-2 rounded-xl bg-ink-950 py-2.5 pl-3 pr-4 text-sm font-medium text-white shadow-lg"
          >
            <IconCheck size={15} className="text-emerald-400" />
            {t.text}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
