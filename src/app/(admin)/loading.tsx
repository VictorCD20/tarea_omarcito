export default function AdminLoading() {
  return (
    <div className="animate-pulse" aria-busy="true" aria-label="Cargando">
      <div className="mb-6 space-y-2">
        <div className="h-7 w-44 rounded-lg bg-slate-200" />
        <div className="h-4 w-96 max-w-full rounded bg-slate-200/70" />
      </div>
      <div className="space-y-2.5">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-16 rounded-2xl border border-slate-200/60 bg-white/70" />
        ))}
      </div>
    </div>
  );
}
