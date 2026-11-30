import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: "Demo Comercial — Gestión de clientes, ventas y abonos",
  description: "Sistema web demostrativo para microemprendimientos. DEMO — datos ficticios.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className={`${inter.variable} min-h-screen bg-paper font-sans text-slate-800 antialiased`}>{children}</body>
    </html>
  );
}
