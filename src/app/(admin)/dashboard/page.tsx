export const runtime = "nodejs";

export default function DashboardPage() {
  // F5 implementará indicadores reales; placeholder de estructura por ahora.
  return (
    <div>
      <h1 className="text-2xl font-bold">Panel</h1>
      <p className="mt-2 text-sm text-slate-600">
        Los indicadores de vendido, cobrado y por cobrar se implementarán en la fase F5
        a partir de los registros reales de ventas y pagos.
      </p>
    </div>
  );
}
