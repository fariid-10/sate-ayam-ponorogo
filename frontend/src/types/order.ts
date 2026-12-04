import type { InventoryItem } from "./product";

export type PaymentMethod = "Tunai" | "QRIS" | "Transfer";
export type ExpenseCategory = "Bahan Baku" | "Operasional" | "Perlengkapan" | "Lainnya";
export type OrderStatus = "MENUNGGU_BAYAR" | "DIPROSES" | "SIAP_DIAMBIL" | "SELESAI" | "DIBATALKAN";

export interface SaleLineItem {
  id: number;
  product_id: number;
  qty_terjual: number;
  harga_satuan: number;
  subtotal: number;
  product: { id: number; nama_produk: string } | null;
}

export interface SaleRecord {
  id: number;
  nomor_invoice: string;
  tanggal_transaksi: string;
  total_pemasukan: number;
  metode_pembayaran: PaymentMethod;
  catatan: string | null;
  created_at: string;
  user: { id: number; name: string } | null;
  items: SaleLineItem[];
}

export interface ExpenseRecord {
  id: number;
  nama_pengeluaran: string;
  kategori: ExpenseCategory;
  nominal: number;
  tanggal_pengeluaran: string;
  keterangan: string | null;
  user?: { id: number; name: string } | null;
}

export interface CustomerOrderItem {
  id: number;
  productId: number;
  qty: number;
  hargaSatuan: number;
  subtotal: number;
  product?: { id: number; namaProduk: string };
}

export interface CustomerOrder {
  id: number;
  nomorAntrean: string;
  namaPelanggan: string;
  noWhatsapp: string | null;
  tipePesanan: string;
  metodePembayaran: PaymentMethod;
  statusPesanan: OrderStatus;
  statusBayar: boolean;
  qrisReference: string | null;
  totalBayar: number;
  catatan: string | null;
  createdAt: string;
  items: CustomerOrderItem[];
}

export interface CashierShift {
  id: number;
  userId: number;
  waktuBuka: string;
  waktuTutup: string | null;
  modalAwal: number;
  kasAkhirFisik: number | null;
  catatanShift: string | null;
  user?: { id: number; name: string };
}

export interface DashboardInsight {
  periode: string;
  total: number;
  transaksi: number;
  uplift: number | null;
  rekomendasi: string;
}

export interface DashboardData {
  currentYear: number;
  availableYears: number[];
  currentMonthLabel: string;
  pemasukanBulanIni: number;
  pengeluaranBulanIni: number;
  labaBersihBulanIni: number;
  pemasukanDelta: number | null;
  pengeluaranDelta: number | null;
  labaDelta: number | null;
  lowStockCount: number;
  lowStockItems: InventoryItem[];
  todayIncome: number;
  todayTxCount: number;
  todaySkewersSold: number;
  paymentBreakdown: Record<PaymentMethod, { total: number; transaksi: number; persentase: number }>;
  topProducts: Array<{ nama_produk: string; kategori: string; total_qty: number; total_omzet: number }>;
  recentSales: Array<{
    id: number;
    nomor_invoice: string;
    tanggal_transaksi: string;
    total_pemasukan: number;
    metode_pembayaran: PaymentMethod;
    total_qty: number;
    user: { id: number; name: string } | null;
  }>;
  allInventorySnapshot: InventoryItem[];
  chartData: {
    monthLabels: string[];
    incomeMonthly: number[];
    expenseMonthly: number[];
    weekly: { labels: string[]; totals: number[]; counts: number[] };
    monthly: { labels: string[]; totals: number[]; counts: number[] };
    yearly: { labels: string[]; totals: number[]; counts: number[] };
  };
  insights: {
    mingguan: DashboardInsight;
    bulanan: DashboardInsight;
    tahunan: DashboardInsight;
  };
}
