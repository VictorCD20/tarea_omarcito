"use client";

import { useRouter } from "next/navigation";
import { inputCls } from "@/components/ui";

export function MonthPicker({ value }: { value: string }) {
  const router = useRouter();
  return (
    <label className="flex items-center gap-2 text-sm font-medium text-slate-600">
      Mes
      <input
        type="month"
        value={value}
        onChange={(e) => {
          if (e.target.value) {
            router.push(`/dashboard?month=${e.target.value}`);
            router.refresh();
          }
        }}
        className={inputCls + " w-40"}
        aria-label="Mes del panel"
      />
    </label>
  );
}
