import { apiFetch } from "./apiClient";
import type { Product } from "@/types/product";
import type {
  CashierShift,
  CustomerOrder,
  OrderStatus,
  PaymentMethod,
  SaleRecord,
} from "@/types/order";
import type { PaginatedResponse } from "@/types/tenant";

export const orderService = {
  getPublicProducts: () => apiFetch<{ products: Product[] }>("/products/public"),

  getActiveProducts: () => apiFetch<{ products: Product[] }>("/products/active"),

  checkoutCustomerOrder: (payload: {
    nama_pelanggan: string;
    no_whatsapp?: string;
    tipe_pesanan: "Dine-in" | "Takeaway";
    metode_pembayaran: PaymentMethod;
    catatan?: string;
    items: Array<{ product_id: number; qty: number }>;
  }) =>
    apiFetch<{ message: string; order: CustomerOrder }>("/orders/checkout", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  trackOrder: (nomorAntrean: string) =>
    apiFetch<{ order: CustomerOrder }>(`/orders/track/${encodeURIComponent(nomorAntrean)}`),

  getOrdersQueue: (status?: OrderStatus) => {
    const qs = status ? `?status=${encodeURIComponent(status)}` : "";
    return apiFetch<{ orders: CustomerOrder[] }>(`/orders${qs}`);
  },

  updateOrderStatus: (id: number, status_pesanan: OrderStatus, status_bayar?: boolean) =>
    apiFetch<{ message: string; order: CustomerOrder }>(`/orders/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status_pesanan, status_bayar }),
    }),

  confirmQrisPayment: (nomorAntrean: string) =>
    apiFetch<{ message: string; order: CustomerOrder }>(
      `/payments/confirm/${encodeURIComponent(nomorAntrean)}`,
      { method: "POST" }
    ),

  getCurrentShift: () =>
    apiFetch<{
      activeShift: CashierShift | null;
      history: CashierShift[];
      recap: { cashToday: number; nonCashToday: number; totalTransactions: number };
    }>("/orders/shifts/current"),

  openShift: (modal_awal: number, catatan_shift?: string) =>
    apiFetch<{ message: string; shift: CashierShift }>("/orders/shifts/open", {
      method: "POST",
      body: JSON.stringify({ modal_awal, catatan_shift }),
    }),

  closeShift: (id: number, kas_akhir_fisik: number, catatan_shift?: string) =>
    apiFetch<{ message: string; shift: CashierShift }>(`/orders/shifts/${id}/close`, {
      method: "POST",
      body: JSON.stringify({ kas_akhir_fisik, catatan_shift }),
    }),

  // Sales (Kasir & Admin)
  getSales: (params: Record<string, string>) => {
    const qs = new URLSearchParams(params).toString();
    return apiFetch<{
      sales: PaginatedResponse<SaleRecord>;
      totalFilteredRevenue: number;
      totalFilteredCount: number;
    }>(`/sales${qs ? `?${qs}` : ""}`);
  },

  getSaleDetail: (id: number | string) =>
    apiFetch<{ sale: SaleRecord }>(`/sales/${id}`),

  createSale: (payload: {
    tanggal_transaksi: string;
    metode_pembayaran: PaymentMethod;
    catatan?: string;
    items: Array<{ product_id: number; qty_terjual: number }>;
  }) =>
    apiFetch<{ message: string; sale: { id: number; nomor_invoice: string } }>("/sales", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};
