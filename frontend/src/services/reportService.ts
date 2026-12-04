import { apiFetch } from "./apiClient";
import type {
  InventoryItem,
  InventorySummary,
  Product,
  StockLogItem,
} from "@/types/product";
import type { DashboardData, ExpenseRecord } from "@/types/order";
import type { AuthUser, PaginatedResponse } from "@/types/tenant";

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
    payload: { jenis_mutasi: string; jumlah: number; keterangan?: string }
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

  getUsers: () => apiFetch<{ users: Array<AuthUser & { createdAt: string }> }>("/auth/users"),

  createUser: (payload: {
    name: string;
    email: string;
    password: string;
    role: "admin" | "kasir";
  }) =>
    apiFetch<{ message: string; user: AuthUser & { createdAt: string } }>("/auth/users", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  deleteUser: (id: number | string) =>
    apiFetch<{ message: string }>(`/auth/users/${id}`, { method: "DELETE" }),
};
