export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  active: boolean;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Product {
  id: string;
  name: string;
  priceCents: number;
  description: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export type SaleStatus = "PAGADA" | "PENDIENTE" | "CANCELADA";

export interface Sale {
  id: string;
  customerId: string;
  createdAt: string;
  cancelledAt: string | null;
  cancellationReason: string | null;
}

export interface SaleItem {
  id: string;
  saleId: string;
  productId: string;
  productNameSnapshot: string;
  unitPriceCents: number;
  quantity: number;
}

export type PaymentKind = "initial" | "installment";

export interface Payment {
  id: string;
  saleId: string;
  kind: PaymentKind;
  amountCents: number;
  createdAt: string;
  voidedAt: string | null;
  voidReason: string | null;
}

export interface SaleSummary extends Sale {
  customerName: string;
  itemsCount: number;
  totalCents: number;
  paidCents: number;
  balanceCents: number;
  status: SaleStatus;
}

export interface SaleDetail extends SaleSummary {
  items: SaleItem[];
  payments: Payment[];
}

export interface PaymentEntry extends Payment {
  customerName: string;
}
