import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import type { SaleDetail, Payment } from "@/types/domain";
import { formatMXN } from "./money";

// Comprobantes NO fiscales, solo para la demo académica.
const INK = rgb(0.12, 0.16, 0.14);
const SLATE = rgb(0.42, 0.46, 0.46);
const EMERALD = rgb(0.02, 0.44, 0.34);
const RED = rgb(0.72, 0.16, 0.16);
const LINE = rgb(0.85, 0.86, 0.84);
const AMBER = rgb(0.65, 0.42, 0.05);

const PAGE_W = 612;
const PAGE_H = 792;
const M = 56;

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleString("es-MX", {
    timeZone: "America/Merida",
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function truncate(font: PDFFont, text: string, size: number, maxW: number): string {
  if (font.widthOfTextAtSize(text, size) <= maxW) return text;
  let t = text;
  while (t.length > 1 && font.widthOfTextAtSize(t + "…", size) > maxW) t = t.slice(0, -1);
  return t + "…";
}

async function newDoc() {
  const doc = await PDFDocument.create();
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const page = doc.addPage([PAGE_W, PAGE_H]);
  return { doc, page, regular, bold };
}

function header(page: PDFPage, bold: PDFFont, regular: PDFFont, docTitle: string, folio: string, dateIso: string) {
  let y = PAGE_H - M;
  page.drawText("Demo Comercial", { x: M, y, size: 18, font: bold, color: EMERALD });
  page.drawText(docTitle, { x: PAGE_W - M - bold.widthOfTextAtSize(docTitle, 14), y: y + 3, size: 14, font: bold, color: INK });
  y -= 16;
  page.drawText("DEMO — datos ficticios · comprobante no fiscal", { x: M, y, size: 9, font: regular, color: AMBER });
  page.drawText(`Folio ${folio}`, { x: PAGE_W - M - regular.widthOfTextAtSize(`Folio ${folio}`, 9), y, size: 9, font: regular, color: SLATE });
  y -= 13;
  page.drawText(`Fecha: ${fmtDate(dateIso)} (America/Merida)`, {
    x: PAGE_W - M - regular.widthOfTextAtSize(`Fecha: ${fmtDate(dateIso)} (America/Merida)`, 9),
    y,
    size: 9,
    font: regular,
    color: SLATE,
  });
  y -= 18;
  page.drawLine({ start: { x: M, y }, end: { x: PAGE_W - M, y }, thickness: 1, color: LINE });
  return y;
}

function footer(page: PDFPage, regular: PDFFont) {
  const t = "Documento demostrativo sin validez fiscal — generado por el sistema Demo Comercial";
  page.drawText(t, { x: M, y: M - 16, size: 8, font: regular, color: SLATE });
}

function stamp(page: PDFPage, bold: PDFFont, text: string, y: number): number {
  const w = bold.widthOfTextAtSize(text, 12);
  page.drawRectangle({ x: M - 6, y: y - 6, width: w + 12, height: 24, borderColor: RED, borderWidth: 1.5, borderOpacity: 0.9, color: rgb(1, 0.96, 0.96) });
  page.drawText(text, { x: M, y: y + 2, size: 12, font: bold, color: RED });
  return y - 32;
}

export async function saleReceiptPdf(sale: SaleDetail): Promise<Uint8Array> {
  const { doc, page, regular, bold } = await newDoc();
  let y = header(page, bold, regular, "COMPROBANTE DE VENTA", sale.id, sale.createdAt);

  y -= 8;
  page.drawText("Cliente", { x: M, y, size: 9, font: bold, color: SLATE });
  y -= 13;
  page.drawText(sale.customerName, { x: M, y, size: 11, font: regular, color: INK });
  y -= 20;

  if (sale.cancelledAt) {
    y = stamp(page, bold, `VENTA CANCELADA — ${truncate(bold, sale.cancellationReason ?? "", 9, 320)}`, y);
  }

  // Tabla de artículos
  const colX = { name: M, qty: 372, unit: 416, amt: 500 };
  page.drawText("ARTÍCULOS", { x: M, y, size: 9, font: bold, color: SLATE });
  y -= 14;
  page.drawText("Producto", { x: colX.name, y, size: 9, font: bold, color: SLATE });
  page.drawText("Cant.", { x: colX.qty, y, size: 9, font: bold, color: SLATE });
  page.drawText("P. unitario", { x: colX.unit, y, size: 9, font: bold, color: SLATE });
  page.drawText("Importe", { x: colX.amt, y, size: 9, font: bold, color: SLATE });
  y -= 6;
  page.drawLine({ start: { x: M, y }, end: { x: PAGE_W - M, y }, thickness: 0.7, color: LINE });
  y -= 14;
  for (const it of sale.items) {
    page.drawText(truncate(regular, it.productNameSnapshot, 10, 300), { x: colX.name, y, size: 10, font: regular, color: INK });
    page.drawText(String(it.quantity), { x: colX.qty, y, size: 10, font: regular, color: INK });
    page.drawText(formatMXN(it.unitPriceCents), { x: colX.unit, y, size: 10, font: regular, color: INK });
    page.drawText(formatMXN(it.unitPriceCents * it.quantity), { x: colX.amt, y, size: 10, font: regular, color: INK });
    y -= 16;
  }
  page.drawLine({ start: { x: M, y }, end: { x: PAGE_W - M, y }, thickness: 0.7, color: LINE });
  y -= 18;

  // Pagos
  if (sale.payments.length > 0) {
    page.drawText("PAGOS", { x: M, y, size: 9, font: bold, color: SLATE });
    y -= 14;
    for (const p of sale.payments) {
      const label = p.kind === "initial" ? "Pago inicial" : "Abono";
      const voided = p.voidedAt ? " — ANULADO" : "";
      page.drawText(`${label} · ${fmtDate(p.createdAt)}${voided}`, { x: M, y, size: 9, font: regular, color: p.voidedAt ? RED : SLATE });
      page.drawText(formatMXN(p.amountCents), { x: colX.amt, y, size: 9, font: regular, color: p.voidedAt ? RED : INK });
      y -= 13;
    }
    y -= 6;
  }

  // Totales
  const rows: [string, string, boolean][] = [
    ["Total de la venta", formatMXN(sale.totalCents), false],
    ["Pagado", formatMXN(sale.paidCents), false],
    ["Saldo", sale.cancelledAt ? "—" : formatMXN(sale.balanceCents), true],
  ];
  for (const [label, value, strong] of rows) {
    page.drawText(label, { x: 400, y, size: 10, font: strong ? bold : regular, color: INK });
    page.drawText(value, { x: PAGE_W - M - bold.widthOfTextAtSize(value, 10), y, size: 10, font: strong ? bold : regular, color: strong && sale.balanceCents > 0 ? RED : INK });
    y -= 15;
  }

  footer(page, regular);
  return doc.save();
}

export async function paymentReceiptPdf(payment: Payment, sale: SaleDetail): Promise<Uint8Array> {
  const { doc, page, regular, bold } = await newDoc();
  const title = payment.kind === "initial" ? "COMPROBANTE DE PAGO INICIAL" : "COMPROBANTE DE ABONO";
  let y = header(page, bold, regular, title, payment.id, payment.createdAt);

  y -= 8;
  page.drawText("Cliente", { x: M, y, size: 9, font: bold, color: SLATE });
  y -= 13;
  page.drawText(sale.customerName, { x: M, y, size: 11, font: regular, color: INK });
  y -= 20;

  if (payment.voidedAt) {
    y = stamp(page, bold, `ABONO ANULADO — ${truncate(bold, payment.voidReason ?? "", 9, 320)}`, y);
  }
  if (sale.cancelledAt) {
    y = stamp(page, bold, "LA VENTA ASOCIADA ESTÁ CANCELADA", y);
  }

  page.drawText("MOVIMIENTO", { x: M, y, size: 9, font: bold, color: SLATE });
  y -= 15;
  const monto = formatMXN(payment.amountCents);
  page.drawText(`Tipo: ${payment.kind === "initial" ? "Pago inicial" : "Abono"}`, { x: M, y, size: 10, font: regular, color: INK });
  y -= 15;
  page.drawText(`Venta: ${sale.id}`, { x: M, y, size: 10, font: regular, color: INK });
  y -= 15;
  page.drawText(`Estado: ${payment.voidedAt ? "Anulado" : "Vigente"}`, { x: M, y, size: 10, font: regular, color: INK });
  y -= 24;

  page.drawText("Monto recibido", { x: M, y, size: 10, font: regular, color: SLATE });
  page.drawText(monto, { x: PAGE_W - M - bold.widthOfTextAtSize(monto, 16), y: y - 4, size: 16, font: bold, color: payment.voidedAt ? RED : EMERALD });
  y -= 30;

  page.drawLine({ start: { x: M, y }, end: { x: PAGE_W - M, y }, thickness: 0.7, color: LINE });
  y -= 18;
  page.drawText("ESTADO ACTUAL DE LA VENTA", { x: M, y, size: 9, font: bold, color: SLATE });
  y -= 15;
  const ctx: [string, string][] = [
    ["Total de la venta", formatMXN(sale.totalCents)],
    ["Pagado vigente", formatMXN(sale.paidCents)],
    ["Saldo", sale.cancelledAt ? "— (venta cancelada)" : formatMXN(sale.balanceCents)],
  ];
  for (const [label, value] of ctx) {
    page.drawText(label, { x: M, y, size: 10, font: regular, color: INK });
    page.drawText(value, { x: PAGE_W - M - regular.widthOfTextAtSize(value, 10), y, size: 10, font: regular, color: INK });
    y -= 15;
  }

  footer(page, regular);
  return doc.save();
}
