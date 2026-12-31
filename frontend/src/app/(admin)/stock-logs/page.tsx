"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { reportService } from "@/services/reportService";
import { ApiError } from "@/services/apiClient";
import type { InventoryItem, StockLogItem } from "@/types/product";
import type { PaginatedResponse } from "@/types/tenant";
import {
  PaginationBar,
  TableWrapper,
  formatDateTime,
  formatStockValue,
} from "@/components/ui/Table";
import { useAdminPageHeader, useAdminShell } from "@/components/admin/AdminShellContext";

const BADGE_MAP: Record<string, [string, string]> = {
  masuk: ["Stok Masuk", "bg-emerald-50 text-emerald-700 border-emerald-200"],
  produksi_dapur: ["Produksi Dapur", "bg-neutral-900 text-white border-neutral-900"],
  keluar_penjualan: ["Keluar Penjualan", "bg-neutral-100 text-neutral-700 border-neutral-200"],
  rusak_basi: ["Rusak / Basi", "bg-red-50 text-red-700 border-red-200"],
  penyesuaian_opname: ["Stock Opname", "bg-amber-50 text-amber-800 border-amber-200"],
};

export default function StockLogsPage() {
  const { showError } = useAdminShell();

  const [inventoryItemId, setInventoryItemId] = useState("");
  const [jenisMutasi, setJenisMutasi] = useState("");
  const [dari, setDari] = useState("");
  const [sampai, setSampai] = useState("");
  const [applied, setApplied] = useState({
    inventory_item_id: "",
    jenis_mutasi: "",
    dari: "",
    sampai: "",
    page: 1,
  });

  const [logs, setLogs] = useState<PaginatedResponse<StockLogItem> | null>(null);
  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  const headerActions = useMemo(() => {
    const expParams: Record<string, string> = {};
    if (applied.dari) expParams.dari = applied.dari;
    if (applied.sampai) expParams.sampai = applied.sampai;
    return (
      <>
        <a
          href={reportService.getReportExportUrl("stock-logs", expParams)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-700 text-xs sm:text-sm font-medium transition-colors"
        >
          Export CSV
        </a>
        <Link
          href="/inventory"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-700 text-xs sm:text-sm font-medium transition-colors"
        >
          &larr; Daftar Stok
        </Link>
      </>
    );
  }, [applied.dari, applied.sampai]);

  useAdminPageHeader(
    "Kartu Stok & Riwayat Mutasi",
    "Audit trail lengkap setiap penambahan produksi dapur, restock, pemotongan penjualan, dan rusak/basi",
    headerActions
  );

  useEffect(() => {
    let active = true;
    const params: Record<string, string> = { page: String(applied.page) };
    if (applied.inventory_item_id) params.inventory_item_id = applied.inventory_item_id;
    if (applied.jenis_mutasi) params.jenis_mutasi = applied.jenis_mutasi;
    if (applied.dari) params.dari = applied.dari;
    if (applied.sampai) params.sampai = applied.sampai;

    reportService
      .getStockLogs(params)
      .then((res) => {
        if (!active) return;
        setLogs(res.logs);
        setInventoryItems(res.inventoryItems);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiError) showError(err.message);
        else showError("Gagal memuat riwayat mutasi stok.");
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
    setApplied({
      inventory_item_id: inventoryItemId,
      jenis_mutasi: jenisMutasi,
      dari,
      sampai,
      page: 1,
    });
  };

  const handleReset = () => {
    setInventoryItemId("");
    setJenisMutasi("");
    setDari("");
    setSampai("");
    setApplied({
      inventory_item_id: "",
      jenis_mutasi: "",
      dari: "",
      sampai: "",
      page: 1,
    });
  };

  const hasFilter = Boolean(
    applied.inventory_item_id || applied.jenis_mutasi || applied.dari || applied.sampai
  );

  return (
    <>
      <section className="bg-white border border-neutral-200 rounded-xl p-4">
        <form onSubmit={handleFilter} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-3">
            <label
              htmlFor="inventory_item_id"
              className="block text-xs font-medium text-neutral-600 mb-1"
            >
              Item Bahan
            </label>
            <select
              id="inventory_item_id"
              value={inventoryItemId}
              onChange={(e) => setInventoryItemId(e.target.value)}
              className="block w-full rounded-lg border-neutral-300 text-sm"
            >
              <option value="">Semua Item</option>
              {inventoryItems.map((inv) => (
                <option key={inv.id} value={String(inv.id)}>
                  {inv.nama_item} ({inv.kode_item})
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-3">
            <label htmlFor="jenis_mutasi" className="block text-xs font-medium text-neutral-600 mb-1">
              Jenis Mutasi
            </label>
            <select
              id="jenis_mutasi"
              value={jenisMutasi}
              onChange={(e) => setJenisMutasi(e.target.value)}
              className="block w-full rounded-lg border-neutral-300 text-sm"
            >
              <option value="">Semua Jenis</option>
              <option value="masuk">Stok Masuk</option>
              <option value="produksi_dapur">Produksi Dapur</option>
              <option value="keluar_penjualan">Keluar Penjualan</option>
              <option value="rusak_basi">Rusak / Basi</option>
              <option value="penyesuaian_opname">Stock Opname</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="dari" className="block text-xs font-medium text-neutral-600 mb-1">
              Dari Tanggal
            </label>
            <input
              id="dari"
              type="date"
              value={dari}
              onChange={(e) => setDari(e.target.value)}
              className="block w-full rounded-lg border-neutral-300 text-sm tabular-nums"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="sampai" className="block text-xs font-medium text-neutral-600 mb-1">
              Sampai Tanggal
            </label>
            <input
              id="sampai"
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
                className="px-3 py-2 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-600 text-sm font-medium"
              >
                Reset
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between">
          <h2 id="stock-logs-heading" className="text-sm font-semibold text-neutral-950">
            Log Mutasi Persediaan
          </h2>
          <span className="text-xs text-neutral-500 tabular-nums">{logs?.total ?? 0} catatan</span>
        </div>

        <TableWrapper labelledBy="stock-logs-heading">
          <table className="data-table responsive-stack text-sm">
            <thead className="bg-neutral-50 text-xs font-semibold uppercase tracking-wider text-neutral-500">
              <tr>
                <th scope="col" className="px-5 py-3 text-left border-b border-neutral-200">
                  Waktu
                </th>
                <th scope="col" className="px-4 py-3 text-left border-b border-neutral-200">
                  Item Bahan
                </th>
                <th scope="col" className="px-4 py-3 text-left border-b border-neutral-200">
                  Jenis Mutasi
                </th>
                <th scope="col" className="px-4 py-3 text-right border-b border-neutral-200">
                  Jumlah
                </th>
                <th scope="col" className="px-4 py-3 text-left border-b border-neutral-200">
                  Keterangan
                </th>
                <th scope="col" className="px-5 py-3 text-left border-b border-neutral-200">
                  Operator
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {loading && !logs ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-neutral-500">
                    Memuat riwayat mutasi stok...
                  </td>
                </tr>
              ) : !logs || logs.data.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-neutral-500">
                    Belum ada riwayat mutasi stok.
                  </td>
                </tr>
              ) : (
                logs.data.map((log) => {
                  const isAddition =
                    log.jenis_mutasi === "penyesuaian_opname"
                      ? log.jumlah >= 0
                      : ["masuk", "produksi_dapur"].includes(log.jenis_mutasi);
                  const [badgeLabel, badgeClass] = BADGE_MAP[log.jenis_mutasi] || [
                    log.jenis_mutasi,
                    "bg-neutral-100 text-neutral-700 border-neutral-200",
                  ];
                  return (
                    <tr key={log.id} className="hover:bg-neutral-50/80">
                      <th
                        scope="row"
                        className="px-5 py-3.5 tabular-nums text-neutral-700 whitespace-nowrap"
                      >
                        {formatDateTime(log.created_at)}
                      </th>
                      <td data-label="Item Bahan" className="px-4 py-3.5">
                        <div className="font-medium text-neutral-950">
                          {log.inventory_item?.nama_item || "-"}
                        </div>
                        <div className="text-xs font-mono text-neutral-400">
                          {log.inventory_item?.kode_item}
                        </div>
                      </td>
                      <td data-label="Jenis Mutasi" className="px-4 py-3.5">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium border ${badgeClass}`}
                        >
                          {badgeLabel}
                        </span>
                      </td>
                      <td
                        data-label="Jumlah"
                        className={`px-4 py-3.5 text-right tabular-nums font-semibold ${
                          isAddition ? "text-emerald-700" : "text-red-700"
                        }`}
                      >
                        {isAddition ? "+" : "-"}
                        {formatStockValue(Math.abs(log.jumlah), log.inventory_item?.satuan)}{" "}
                        <span className="text-xs font-normal text-neutral-500">
                          {log.inventory_item?.satuan}
                        </span>
                      </td>
                      <td data-label="Keterangan" className="px-4 py-3.5 text-neutral-600">
                        {log.keterangan || "-"}
                      </td>
                      <td data-label="Operator" className="px-5 py-3.5 text-neutral-500 text-xs">
                        {log.user?.name || "Sistem"}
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
    </>
  );
}
