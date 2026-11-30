import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Demo Comercial — Gestión de clientes, ventas y abonos",
  description: "Sistema web demostrativo para microemprendimientos. DEMO — datos ficticios.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">{children}</body>
    </html>
  );
}
