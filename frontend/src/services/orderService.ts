import { apiFetch } from "./apiClient";
import type { Product } from "@/types/product";
import type {
  CashierShift,
  CateringQueueItem,
  CateringSettleResponse,
  CustomerOrder,
  OrderStatus,
  PaymentMethod,
  PromoBannerRecord,
  SaleRecord,
  StorePublicStatus,
} from "@/types/order";
import type { PaginatedResponse } from "@/types/tenant";

export const orderService = {
  getStoreStatus: () => apiFetch<StorePublicStatus>("/orders/store-status"),

  getPublicPromos: () => apiFetch<{ promos: PromoBannerRecord[] }>("/promos/public"),

  getPublicProducts: () => apiFetch<{ products: Product[] }>("/products/public"),

  getActiveProducts: () => apiFetch<{ products: Product[] }>("/products/active"),

  checkoutCustomerOrder: (payload: {
    nama_pelanggan: string;
    no_whatsapp?: string;
    tipe_pesanan: "Dine-in" | "Takeaway";
    nomor_meja?: string;
    waktu_ambil?: string;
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

  getOrdersQueue: (status?: OrderStatus, today?: boolean) => {
    const sp = new URLSearchParams();
    if (status) sp.set("status", status);
    if (today) sp.set("today", "true");
    const qs = sp.toString();
    return apiFetch<{ orders: CustomerOrder[] }>(`/orders${qs ? `?${qs}` : ""}`);
  },

  getCateringQueue: () =>
    apiFetch<{ orders: CateringQueueItem[] }>("/orders/catering-queue"),

  settleCateringOrder: (
    id: number,
    payload: {
      metode_pembayaran: PaymentMethod;
      catatan?: string;
      mark_completed?: boolean;
    }
  ) =>
    apiFetch<CateringSettleResponse>(`/orders/catering/${id}/settle`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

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
      defaultOpeningCash: number;
      recap: {
        cashToday: number;
        nonCashToday: number;
        totalTransactions: number;
        pettyCashToday: number;
      } | null;
    }>("/orders/shifts/current"),

  updateShiftConfig: (default_opening_cash: number) =>
    apiFetch<{ message: string; defaultOpeningCash: number }>("/orders/shifts/config", {
      method: "PUT",
      body: JSON.stringify({ default_opening_cash }),
    }),

  openShift: (modal_awal: number, catatan_shift?: string) =>
    apiFetch<{ message: string; shift: CashierShift }>("/orders/shifts/open", {
      method: "POST",
      body: JSON.stringify({ modal_awal, catatan_shift }),
    }),

  recordShiftExpense: (
    shiftId: number,
    payload: {
      kategori: "Gas LPG" | "Es Batu" | "Plastik & Kemasan" | "Bahan Tambahan" | "Operasional Laci";
      nominal: number;
      keterangan: string;
    }
  ) =>
    apiFetch<{ message: string }>(`/orders/shifts/${shiftId}/expenses`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  closeShift: (id: number, kas_akhir_fisik: number, catatan_shift?: string) =>
    apiFetch<{ message: string; shift: CashierShift }>(`/orders/shifts/${id}/close`, {
      method: "POST",
      body: JSON.stringify({ kas_akhir_fisik, catatan_shift }),
    }),

  getShiftHistory: () =>
    apiFetch<{ activeShiftId: number | null; sales: SaleRecord[] }>("/sales/shift-history"),

  requestSaleVoid: (saleId: number, alasan: string) =>
    apiFetch<{ message: string }>(`/sales/${saleId}/void-request`, {
      method: "POST",
      body: JSON.stringify({ alasan }),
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
