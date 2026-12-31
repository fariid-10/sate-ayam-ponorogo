"use client";

import { useEffect, useState } from "react";
import { reportService } from "@/services/reportService";
import { ApiError } from "@/services/apiClient";
import type { AuditLogRecord } from "@/types/order";
import type { PaginatedResponse } from "@/types/tenant";
import { PaginationBar, TableWrapper, formatDateTime } from "@/components/ui/Table";
import { useAdminPageHeader, useAdminShell } from "@/components/admin/AdminShellContext";

const ENTITY_BADGE: Record<string, { label: string; cls: string }> = {
  user: { label: "Akun", cls: "bg-neutral-900 text-white border-neutral-900" },
  settings: { label: "Pengaturan", cls: "bg-amber-50 text-amber-800 border-amber-200" },
  inventory: { label: "Inventori", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  product: { label: "Produk", cls: "bg-neutral-100 text-neutral-800 border-neutral-200" },
  expense: { label: "Pengeluaran", cls: "bg-red-50 text-red-700 border-red-200" },
  catering: { label: "Catering", cls: "bg-neutral-100 text-neutral-700 border-neutral-300" },
  promo: { label: "Promo", cls: "bg-amber-50 text-amber-800 border-amber-200" },
};

export default function AuditLogsPage() {
  const { showError } = useAdminShell();

  const [entity, setEntity] = useState("");
  const [search, setSearch] = useState("");
  const [dari, setDari] = useState("");
  const [sampai, setSampai] = useState("");
  const [applied, setApplied] = useState({
    entity: "",
    search: "",
    dari: "",
    sampai: "",
    page: 1,
  });

  const [logs, setLogs] = useState<PaginatedResponse<AuditLogRecord> | null>(null);
  const [loading, setLoading] = useState(true);

  useAdminPageHeader(
    "Log Aktivitas Admin (Audit Trail)",
    "Catatan otomatis setiap perubahan akun, payment gateway, stok opname, produk, pengeluaran, dan catering"
  );

  useEffect(() => {
    let active = true;
    const params: Record<string, string> = { page: String(applied.page) };
    if (applied.entity) params.entity = applied.entity;
    if (applied.search) params.search = applied.search;
    if (applied.dari) params.dari = applied.dari;
    if (applied.sampai) params.sampai = applied.sampai;

    reportService
      .getAuditLogs(params)
      .then((res) => {
        if (active) setLogs(res.logs);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiError) showError(err.message);
        else showError("Gagal memuat log aktivitas admin.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [applied, showError]);

  const handleFilter = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setApplied({ entity, search, dari, sampai, page: 1 });
  };

  const handleReset = () => {
    setEntity("");
    setSearch("");
    setDari("");
    setSampai("");
    setLoading(true);
    setApplied({ entity: "", search: "", dari: "", sampai: "", page: 1 });
  };

  const hasFilter = Boolean(applied.entity || applied.search || applied.dari || applied.sampai);

  return (
    <div className="space-y-6">
      <section className="bg-white border border-neutral-200 rounded-xl p-4">
        <form onSubmit={handleFilter} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-3">
            <label htmlFor="aud-entity" className="block text-xs font-medium text-neutral-600 mb-1">
              Modul / Entitas
            </label>
            <select
              id="aud-entity"
              value={entity}
              onChange={(e) => setEntity(e.target.value)}
              className="block w-full rounded-lg border-neutral-300 text-sm"
            >
              <option value="">Semua Modul</option>
              <option value="user">Akun</option>
              <option value="settings">Pengaturan</option>
              <option value="inventory">Inventori</option>
              <option value="product">Produk</option>
              <option value="expense">Pengeluaran</option>
              <option value="catering">Catering</option>
              <option value="promo">Promo &amp; Banner</option>
            </select>
          </div>
          <div className="sm:col-span-3">
            <label htmlFor="aud-search" className="block text-xs font-medium text-neutral-600 mb-1">
              Cari Aksi / Ringkasan
            </label>
            <input
              id="aud-search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Contoh: OPNAME, Midtrans, kasir..."
              className="block w-full rounded-lg border-neutral-300 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="aud-dari" className="block text-xs font-medium text-neutral-600 mb-1">
              Dari
            </label>
            <input
              id="aud-dari"
              type="date"
              value={dari}
              onChange={(e) => setDari(e.target.value)}
              className="block w-full rounded-lg border-neutral-300 text-sm tabular-nums"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="aud-sampai" className="block text-xs font-medium text-neutral-600 mb-1">
              Sampai
            </label>
            <input
              id="aud-sampai"
              type="date"
              value={sampai}
              onChange={(e) => setSampai(e.target.value)}
              className="block w-full rounded-lg border-neutral-300 text-sm tabular-nums"
            />
          </div>
          <div className="sm:col-span-2 flex gap-2">
            <button
              type="submit"
              className="flex-1 px-3 py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-white text-sm font-medium"
            >
              Filter
            </button>
            {hasFilter && (
              <button
                type="button"
                onClick={handleReset}
                className="px-3 py-2 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-700 text-sm font-medium"
              >
                Reset
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between">
          <h2 id="audit-logs-heading" className="text-sm font-semibold text-neutral-950">
            Riwayat Aktivitas (Read-Only)
          </h2>
          <span className="text-xs text-neutral-500 tabular-nums">{logs?.total ?? 0} catatan</span>
        </div>

        <TableWrapper labelledBy="audit-logs-heading">
          <table className="data-table responsive-stack text-sm">
            <thead className="bg-neutral-50 text-xs font-semibold uppercase tracking-wider text-neutral-500">
              <tr>
                <th scope="col" className="px-5 py-3 text-left border-b border-neutral-200">
                  Waktu
                </th>
                <th scope="col" className="px-4 py-3 text-left border-b border-neutral-200">
                  Pelaku
                </th>
                <th scope="col" className="px-4 py-3 text-left border-b border-neutral-200">
                  Modul
                </th>
                <th scope="col" className="px-4 py-3 text-left border-b border-neutral-200">
                  Aksi
                </th>
                <th scope="col" className="px-4 py-3 text-left border-b border-neutral-200">
                  Ringkasan Perubahan
                </th>
                <th scope="col" className="px-5 py-3 text-right border-b border-neutral-200">
                  IP
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {loading && !logs ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-neutral-500">
                    Memuat log aktivitas...
                  </td>
                </tr>
              ) : !logs || logs.data.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-neutral-500">
                    Belum ada catatan aktivitas admin yang sesuai filter.
                  </td>
                </tr>
              ) : (
                logs.data.map((log) => {
                  const badge = ENTITY_BADGE[log.entity] || {
                    label: log.entity,
                    cls: "bg-neutral-100 text-neutral-700 border-neutral-200",
                  };
                  return (
                    <tr key={log.id} className="hover:bg-neutral-50/70 align-top">
                      <th scope="row" className="px-5 py-3.5 tabular-nums text-neutral-700 whitespace-nowrap">
                        {formatDateTime(log.createdAt)}
                      </th>
                      <td data-label="Pelaku" className="px-4 py-3.5 whitespace-nowrap">
                        <div className="font-medium text-neutral-950">
                          {log.user?.name || "Sistem"}
                        </div>
                        {log.user?.email && (
                          <div className="text-[11px] text-neutral-400">{log.user.email}</div>
                        )}
                      </td>
                      <td data-label="Modul" className="px-4 py-3.5">
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold border ${badge.cls}`}>
                          {badge.label}
                        </span>
                      </td>
                      <td data-label="Aksi" className="px-4 py-3.5 font-mono text-xs text-neutral-700 whitespace-nowrap">
                        {log.action}
                      </td>
                      <td data-label="Ringkasan" className="px-4 py-3.5 text-neutral-700 text-xs leading-relaxed">
                        {log.summary}
                      </td>
                      <td data-label="IP" className="px-5 py-3.5 text-right font-mono text-[11px] text-neutral-400 whitespace-nowrap">
                        {log.ipAddress || "-"}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </TableWrapper>

        {logs && (
          <PaginationBar
            currentPage={logs.current_page}
            lastPage={logs.last_page}
            total={logs.total}
            perPage={logs.per_page}
            onPageChange={(p) => setApplied((prev) => ({ ...prev, page: p }))}
          />
        )}
      </section>
    </div>
  );
}
