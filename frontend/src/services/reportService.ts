import { apiFetch } from "./apiClient";
import type {
  InventoryItem,
  InventorySummary,
  Product,
  StockLogItem,
} from "@/types/product";
import type {
  AuditLogRecord,
  CashierShift,
  CateringOrder,
  CateringSummary,
  CustomerDirectoryEntry,
  DashboardData,
  ExpenseRecord,
  PromoBannerRecord,
  ReportStatementData,
  ReportSummaryData,
} from "@/types/order";
import type {
  AuthUser,
  PaginatedResponse,
  PaymentTestResult,
  StoreSettingsData,
} from "@/types/tenant";

export const reportService = {
  // Dashboard Analytics
  getDashboard: (year?: number) =>
    apiFetch<DashboardData>(`/dashboard${year ? `?year=${year}` : ""}`),

  // Inventory & Stock Logs
  getInventory: (params: Record<string, string>) => {
    const qs = new URLSearchParams(params).toString();
    return apiFetch<{
      items: PaginatedResponse<InventoryItem>;
      summary: InventorySummary;
    }>(`/inventory${qs ? `?${qs}` : ""}`);
  },

  getAllInventory: () =>
    apiFetch<{ items: InventoryItem[] }>("/inventory/all"),

  getInventoryItem: (id: number | string) =>
    apiFetch<{ item: InventoryItem }>(`/inventory/${id}`),

  createInventoryItem: (payload: Record<string, unknown>) =>
    apiFetch<{ message: string; item: InventoryItem }>("/inventory", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateInventoryItem: (id: number | string, payload: Record<string, unknown>) =>
    apiFetch<{ message: string; item: InventoryItem }>(`/inventory/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  deleteInventoryItem: (id: number | string) =>
    apiFetch<{ message: string }>(`/inventory/${id}`, { method: "DELETE" }),

  adjustStock: (
    id: number | string,
    payload: {
      jenis_mutasi: string;
      jumlah: number;
      keterangan?: string;
      record_expense?: boolean;
      expense_nominal?: number;
    }
  ) =>
    apiFetch<{ message: string }>(`/inventory/${id}/adjust-stock`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getStockLogs: (params: Record<string, string>) => {
    const qs = new URLSearchParams(params).toString();
    return apiFetch<{
      logs: PaginatedResponse<StockLogItem>;
      inventoryItems: InventoryItem[];
    }>(`/inventory/logs${qs ? `?${qs}` : ""}`);
  },

  // Products & BOM
  getProducts: (params: Record<string, string>) => {
    const qs = new URLSearchParams(params).toString();
    return apiFetch<{ products: PaginatedResponse<Product> }>(
      `/products${qs ? `?${qs}` : ""}`
    );
  },

  getProduct: (id: number | string) =>
    apiFetch<{ product: Product }>(`/products/${id}`),

  createProduct: (payload: Record<string, unknown>) =>
    apiFetch<{ message: string; product: Product }>("/products", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateProduct: (id: number | string, payload: Record<string, unknown>) =>
    apiFetch<{ message: string; product: Product }>(`/products/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  deleteProduct: (id: number | string) =>
    apiFetch<{ message: string }>(`/products/${id}`, { method: "DELETE" }),

  toggleProductActive: (id: number | string, is_active?: boolean) =>
    apiFetch<{ message: string; product: Product }>(`/products/${id}/toggle-active`, {
      method: "PATCH",
      body: JSON.stringify(typeof is_active === "boolean" ? { is_active } : {}),
    }),

  // Expenses
  getExpenses: (params: Record<string, string>) => {
    const qs = new URLSearchParams(params).toString();
    return apiFetch<{
      expenses: PaginatedResponse<ExpenseRecord>;
      totalFilteredNominal: number;
      totalFilteredCount: number;
    }>(`/expenses${qs ? `?${qs}` : ""}`);
  },

  getExpense: (id: number | string) =>
    apiFetch<{ expense: ExpenseRecord }>(`/expenses/${id}`),

  createExpense: (payload: Record<string, unknown>) =>
    apiFetch<{ message: string }>("/expenses", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateExpense: (id: number | string, payload: Record<string, unknown>) =>
    apiFetch<{ message: string }>(`/expenses/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  deleteExpense: (id: number | string) =>
    apiFetch<{ message: string }>(`/expenses/${id}`, { method: "DELETE" }),

  // Profile & Users
  getProfile: () => apiFetch<{ user: AuthUser }>("/profile"),

  updateProfile: (payload: { name: string; email: string }) =>
    apiFetch<{ status: string; user: AuthUser }>("/profile", {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  updatePassword: (payload: {
    current_password: string;
    password: string;
    password_confirmation: string;
  }) =>
    apiFetch<{ status: string }>("/profile/password", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  deleteAccount: (password: string) =>
    apiFetch<{ message: string }>("/profile", {
      method: "DELETE",
      body: JSON.stringify({ password }),
    }),

  getUsers: () =>
    apiFetch<{ users: Array<AuthUser & { createdAt: string; isActive: boolean }> }>("/auth/users"),

  createUser: (payload: {
    name: string;
    email: string;
    password: string;
    role: "admin" | "kasir";
  }) =>
    apiFetch<{ message: string; user: AuthUser & { createdAt: string; isActive: boolean } }>(
      "/auth/users",
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    ),

  updateUser: (
    id: number | string,
    payload: {
      name?: string;
      email?: string;
      role?: "admin" | "kasir";
      is_active?: boolean;
      password?: string;
    }
  ) =>
    apiFetch<{ message: string; user: AuthUser & { createdAt: string; isActive: boolean } }>(
      `/auth/users/${id}`,
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      }
    ),

  deleteUser: (id: number | string) =>
    apiFetch<{ message: string }>(`/auth/users/${id}`, { method: "DELETE" }),

  // Store & Payment Gateway Settings (Midtrans / Xendit)
  getStoreSettings: () => apiFetch<{ settings: StoreSettingsData }>("/settings"),

  updateStoreSettings: (payload: Record<string, unknown>) =>
    apiFetch<{ message: string; settings: StoreSettingsData }>("/settings", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  testPaymentSettings: () =>
    apiFetch<PaymentTestResult>("/settings/test-payment", { method: "POST" }),

  // Reports & Exports
  getReportSummary: (params: Record<string, string>) => {
    const qs = new URLSearchParams(params).toString();
    return apiFetch<ReportSummaryData>(`/reports/summary${qs ? `?${qs}` : ""}`);
  },

  getReportStatement: (params: Record<string, string>) => {
    const qs = new URLSearchParams(params).toString();
    return apiFetch<ReportStatementData>(`/reports/statement${qs ? `?${qs}` : ""}`);
  },

  getReportExportUrl: (
    type: "sales" | "expenses" | "stock-logs" | "pnl",
    params: Record<string, string> = {}
  ) => {
    const baseApi = process.env.NEXT_PUBLIC_API_URL || "/api/v1";
    const qs = new URLSearchParams({ type, ...params }).toString();
    return `${baseApi}/reports/export?${qs}`;
  },

  // Cashier Shift History (Admin)
  getShiftsHistory: (params: Record<string, string> = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiFetch<{ activeShift: CashierShift | null; history: CashierShift[] }>(
      `/orders/shifts/history${qs ? `?${qs}` : ""}`
    );
  },

  // Stock Opname
  submitStockOpname: (payload: {
    catatan?: string;
    items: Array<{ inventory_item_id: number; stok_fisik: number }>;
  }) =>
    apiFetch<{
      message: string;
      adjustedCount: number;
      unchangedCount: number;
      totalVarianceValue: number;
    }>("/inventory/opname", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getOpnameHistory: () =>
    apiFetch<{ logs: StockLogItem[] }>("/inventory/opname/history"),

  // Customers & Catering
  getCustomerDirectory: (search?: string) => {
    const qs = search ? `?search=${encodeURIComponent(search)}` : "";
    return apiFetch<{ customers: CustomerDirectoryEntry[] }>(`/customers/directory${qs}`);
  },

  getCateringOrders: (params: Record<string, string> = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiFetch<{ orders: CateringOrder[]; summary: CateringSummary }>(
      `/customers/catering${qs ? `?${qs}` : ""}`
    );
  },

  createCateringOrder: (payload: Record<string, unknown>) =>
    apiFetch<{ message: string; order: CateringOrder }>("/customers/catering", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateCateringOrder: (id: number | string, payload: Record<string, unknown>) =>
    apiFetch<{ message: string; order: CateringOrder }>(`/customers/catering/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  deleteCateringOrder: (id: number | string) =>
    apiFetch<{ message: string }>(`/customers/catering/${id}`, { method: "DELETE" }),

  // Audit Logs
  getAuditLogs: (params: Record<string, string> = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiFetch<{ logs: PaginatedResponse<AuditLogRecord> }>(
      `/audit-logs${qs ? `?${qs}` : ""}`
    );
  },

  // Promo Banners (Admin CRUD for /cart PromoSlider)
  getPromos: () => apiFetch<{ promos: PromoBannerRecord[] }>("/promos"),

  createPromo: (payload: Record<string, unknown>) =>
    apiFetch<{ message: string; promo: PromoBannerRecord }>("/promos", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updatePromo: (id: number | string, payload: Record<string, unknown>) =>
    apiFetch<{ message: string; promo: PromoBannerRecord }>(`/promos/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  deletePromo: (id: number | string) =>
    apiFetch<{ message: string }>(`/promos/${id}`, { method: "DELETE" }),
};
