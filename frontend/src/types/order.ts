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
  tipe_pesanan?: string;
  nama_pelanggan?: string | null;
  uang_diterima?: number | null;
  kembalian?: number | null;
  is_voided?: boolean;
  void_status?: "PENDING" | "APPROVED" | "REJECTED" | null;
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
  nomorMeja?: string | null;
  waktuAmbil?: string | null;
  metodePembayaran: PaymentMethod;
  paymentProvider?: string | null;
  statusPesanan: OrderStatus;
  statusBayar: boolean;
  qrisReference: string | null;
  qrisPayload?: string | null;
  paymentUrl?: string | null;
  paymentExpiredAt?: string | null;
  totalBayar: number;
  catatan: string | null;
  saleId?: number | null;
  createdAt: string;
  items: CustomerOrderItem[];
}

export interface StorePublicStatus {
  isStoreOpen: boolean;
  enableSelfOrder: boolean;
  paymentProvider: string;
}

export interface PromoBannerRecord {
  id: number;
  badge: string;
  title: string;
  description: string;
  is_active: boolean;
  sort_order: number;
  starts_at: string | null;
  ends_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CateringQueueItem {
  id: number;
  kodePesanan: string;
  namaPemesan: string;
  noWhatsapp: string | null;
  namaAcara: string;
  tanggalAcara: string;
  waktuAcara: string | null;
  lokasiPengiriman: string | null;
  rincianPaket: string;
  jumlahPorsi: number;
  totalHarga: number;
  uangMukaDp: number;
  sisaBayar: number;
  statusBayar: CateringPaymentStatus;
  statusPesanan: CateringOrderStatus;
  catatan: string | null;
}

export interface CateringSettleResponse {
  message: string;
  sale: {
    id: number;
    nomor_invoice: string;
    total_pemasukan: number;
    metode_pembayaran: PaymentMethod;
  };
  catering: {
    id: number;
    kodePesanan: string;
    statusBayar: CateringPaymentStatus;
    statusPesanan: CateringOrderStatus;
  };
  receipt: {
    judulStruk: string;
    nomorInvoice: string;
    tanggal: string;
    kasir: string;
    metode: string;
    pelanggan: string;
    infoLokasi: string;
    catatan: string;
    items: Array<{ nama: string; qty: number; harga: number; subtotal: number }>;
    total: number;
  };
}

export interface ShiftExpenseRecord {
  id: number;
  kategori: string;
  nominal: number;
  keterangan: string;
  userKodeAkun?: string | null;
  createdAt: string;
  user?: { id: number; name: string; kodeAkun?: string | null };
}

export interface CashierShift {
  id: number;
  userId: number;
  userKodeAkun?: string | null;
  closedById?: number | null;
  closedByKodeAkun?: string | null;
  waktuBuka: string;
  waktuTutup: string | null;
  modalAwal: number;
  kasAkhirFisik: number | null;
  catatanShift: string | null;
  user?: { id: number; name: string; kodeAkun?: string | null };
  closedBy?: { id: number; name: string; kodeAkun?: string | null } | null;
  cashSales?: number;
  nonCashSales?: number;
  totalSales?: number;
  txCount?: number;
  expectedCash?: number | null;
  variance?: number | null;
  pettyCashTotal?: number;
  discrepancy?: number | null;
  shiftExpenses?: ShiftExpenseRecord[];
}

export interface ReportSummaryData {
  dari: string | null;
  sampai: string | null;
  totalRevenue: number;
  estimatedHpp: number;
  grossProfit: number;
  grossMarginPct: number;
  totalExpense: number;
  netProfit: number;
  netMarginPct: number;
  salesCount: number;
  expensesCount: number;
  paymentBreakdown: Record<PaymentMethod, { total: number; transaksi: number; persentase: number }>;
  expenseByCategory: Array<{ kategori: string; total: number; count: number }>;
  topProducts: Array<{
    nama_produk: string;
    kategori: string;
    qty: number;
    omzet: number;
    hpp: number;
    labaKotor: number;
  }>;
}

export interface ReportStatementProduct {
  nama_produk: string;
  kategori: string;
  qty: number;
  omzet: number;
  hpp: number;
  labaKotor: number;
}

export interface ReportStatementSaleRow {
  id: number;
  nomorInvoice: string;
  tanggalTransaksi: string;
  metodePembayaran: PaymentMethod;
  totalPemasukan: number;
  operator: string;
  catatan: string | null;
  totalQty: number;
  itemsSummary: string;
}

export interface ReportStatementExpenseRow {
  id: number;
  tanggalPengeluaran: string;
  namaPengeluaran: string;
  kategori: string;
  nominal: number;
  operator: string;
  keterangan: string | null;
}

export interface ReportStatementData {
  documentNumber: string;
  generatedAt: string;
  printedBy: {
    name: string;
    email: string;
  };
  store: {
    storeId: string;
    name: string;
    address: string;
    phone: string;
  };
  summary: ReportSummaryData;
  allProducts: ReportStatementProduct[];
  salesLedger: ReportStatementSaleRow[];
  expensesLedger: ReportStatementExpenseRow[];
}

export type CateringPaymentStatus = "BELUM_DP" | "DP_LUNAS" | "LUNAS";
export type CateringOrderStatus = "BARU" | "DIPERSIAPKAN" | "SELESAI" | "DIBATALKAN";

export interface CateringOrder {
  id: number;
  kodePesanan: string;
  namaPemesan: string;
  noWhatsapp: string | null;
  namaAcara: string;
  tanggalAcara: string;
  waktuAcara: string | null;
  lokasiPengiriman: string | null;
  rincianPaket: string;
  jumlahPorsi: number;
  totalHarga: number;
  uangMukaDp: number;
  sisaBayar: number;
  statusBayar: CateringPaymentStatus;
  statusPesanan: CateringOrderStatus;
  catatan: string | null;
  createdAt: string;
  updatedAt: string;
  user?: { id: number; name: string } | null;
}

export interface CateringSummary {
  upcomingCount: number;
  totalOmzet: number;
  totalDpMasuk: number;
  totalSisaPiutang: number;
}

export interface CustomerDirectoryEntry {
  key: string;
  nama: string;
  noWhatsapp: string | null;
  totalSelfOrders: number;
  totalCateringOrders: number;
  totalOrders: number;
  totalSpent: number;
  lastOrderAt: string;
  sources: string[];
}

export interface AuditLogRecord {
  id: number;
  storeId: string;
  userId: number | null;
  action: string;
  entity: string;
  entityId: string | null;
  summary: string;
  ipAddress: string | null;
  createdAt: string;
  user: { id: number; name: string; email: string } | null;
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
  activeOnlineOrdersCount?: number;
  activeShift?: CashierShift | null;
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
