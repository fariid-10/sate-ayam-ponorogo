"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { reportService } from "@/services/reportService";
import { ApiError } from "@/services/apiClient";
import type { InventoryItem, StockLogItem } from "@/types/product";
import {
  TableWrapper,
  formatDateTime,
  formatRupiahNumber,
  formatStockValue,
} from "@/components/ui/Table";
import { useAdminPageHeader, useAdminShell } from "@/components/admin/AdminShellContext";

export default function StockOpnamePage() {
  const { showSuccess, showError, refreshAuth } = useAdminShell();

  const [items, setItems] = useState<InventoryItem[]>([]);
  const [history, setHistory] = useState<StockLogItem[]>([]);
  const [fisikInputs, setFisikInputs] = useState<Record<number, string>>({});
  const [catatan, setCatatan] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [invRes, histRes] = await Promise.all([
        reportService.getAllInventory(),
        reportService.getOpnameHistory(),
      ]);
      setItems(invRes.items);
      setHistory(histRes.logs);
      const nextInputs: Record<number, string> = {};
      for (const it of invRes.items) {
        nextInputs[it.id] = String(it.stok_tersedia);
      }
      setFisikInputs(nextInputs);
    } catch (err) {
      if (err instanceof ApiError) showError(err.message);
      else showError("Gagal memuat data inventori untuk stock opname.");
    } finally {
      setLoading(false);
    }
  }, [showError]);

  useEffect(() => {
    let active = true;
    Promise.all([reportService.getAllInventory(), reportService.getOpnameHistory()])
      .then(([invRes, histRes]) => {
        if (!active) return;
        setItems(invRes.items);
        setHistory(histRes.logs);
        const nextInputs: Record<number, string> = {};
        for (const it of invRes.items) {
          nextInputs[it.id] = String(it.stok_tersedia);
        }
        setFisikInputs(nextInputs);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiError) showError(err.message);
        else showError("Gagal memuat data inventori untuk stock opname.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [showError]);

  const headerActions = useMemo(
    () => (
      <Link
        href="/stock-logs"
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-700 text-xs sm:text-sm font-medium transition-colors"
      >
        Riwayat Mutasi
      </Link>
    ),
    []
  );

  useAdminPageHeader(
    "Stock Opname Periodik",
    "Cocokkan stok fisik aktual dengan stok sistem — tercatat khusus sebagai penyesuaian opname",
    headerActions
  );

  const computedRows = useMemo(() => {
    return items.map((item) => {
      const raw = fisikInputs[item.id];
      const parsed = raw !== undefined && raw.trim() !== "" ? Number(raw) : item.stok_tersedia;
      const stokFisik = Number.isFinite(parsed) && parsed >= 0 ? parsed : item.stok_tersedia;
      const diff = Math.round((stokFisik - item.stok_tersedia) * 1000) / 1000;
      const hasVariance = Math.abs(diff) >= 0.001;
      const varianceValue = Math.round(diff * item.harga_modal_per_satuan);
      return { item, stokFisik, diff, hasVariance, varianceValue };
    });
  }, [items, fisikInputs]);

  const varianceCount = computedRows.filter((r) => r.hasVariance).length;
  const totalVarianceValue = computedRows.reduce((sum, r) => sum + r.varianceValue, 0);

  const handleResetToSystem = () => {
    const next: Record<number, string> = {};
    for (const it of items) {
      next[it.id] = String(it.stok_tersedia);
    }
    setFisikInputs(next);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || varianceCount === 0) return;
    setSubmitting(true);
    try {
      const res = await reportService.submitStockOpname({
        catatan: catatan.trim() || undefined,
        items: computedRows.map((r) => ({
          inventory_item_id: r.item.id,
          stok_fisik: r.stokFisik,
        })),
      });
      showSuccess(res.message);
      setCatatan("");
      await Promise.all([loadData(), refreshAuth()]);
    } catch (err) {
      if (err instanceof ApiError) showError(err.message, err.allMessages());
      else showError("Gagal menyimpan hasil stock opname.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Live Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-neutral-200 rounded-xl p-4">
          <div className="text-xs font-medium uppercase tracking-wider text-neutral-500">
            Total Item Diperiksa
          </div>
          <div className="mt-2 text-2xl font-semibold text-neutral-950 tabular-nums">
            {items.length} <span className="text-sm font-normal text-neutral-500">item</span>
          </div>
        </div>

        <div
          className={`bg-white border ${
            varianceCount > 0 ? "border-amber-200" : "border-neutral-200"
          } rounded-xl p-4`}
        >
          <div className="text-xs font-medium uppercase tracking-wider text-neutral-500">
            Item Ada Selisih
          </div>
          <div
            className={`mt-2 text-2xl font-semibold tabular-nums ${
              varianceCount > 0 ? "text-amber-700" : "text-neutral-950"
            }`}
          >
            {varianceCount} <span className="text-sm font-normal text-neutral-500">item</span>
          </div>
        </div>

        <div className="bg-white border border-neutral-200 rounded-xl p-4">
          <div className="text-xs font-medium uppercase tracking-wider text-neutral-500">
            Estimasi Nilai Selisih
          </div>
          <div
            className={`mt-2 text-2xl font-semibold tabular-nums ${
              totalVarianceValue > 0
                ? "text-emerald-700"
                : totalVarianceValue < 0
                ? "text-red-700"
                : "text-neutral-950"
            }`}
          >
            {totalVarianceValue > 0 ? "+Rp " : totalVarianceValue < 0 ? "-Rp " : "Rp "}
            {formatRupiahNumber(Math.abs(totalVarianceValue))}
          </div>
        </div>
      </section>

      {/* Opname Form Table */}
      <form onSubmit={handleSubmit} className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-neutral-200 flex flex-wrap items-end justify-between gap-3">
          <div className="flex-1 min-w-[240px]">
            <label htmlFor="opname-catatan" className="block text-xs font-medium text-neutral-600 mb-1">
              Catatan Opname (Opsional)
            </label>
            <input
              id="opname-catatan"
              type="text"
              maxLength={255}
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder="Contoh: Opname penutupan malam / cek gudang mingguan"
              className="block w-full max-w-md rounded-lg border-neutral-300 text-sm"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleResetToSystem}
              disabled={items.length === 0}
              className="px-3.5 py-2 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 disabled:opacity-50 text-neutral-700 text-xs sm:text-sm font-medium transition-colors"
            >
              Isi Sama Seperti Sistem
            </button>
            <button
              type="submit"
              disabled={submitting || varianceCount === 0}
              className="px-4 py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 disabled:opacity-40 text-white text-xs sm:text-sm font-medium transition-colors"
            >
              {submitting
                ? "Menyimpan..."
                : varianceCount > 0
                ? `Simpan Hasil Opname (${varianceCount})`
                : "Simpan Hasil Opname"}
            </button>
          </div>
        </div>

        <TableWrapper ariaLabel="Daftar input stock opname">
          <table className="data-table responsive-stack text-sm">
            <thead className="bg-neutral-50 text-xs font-semibold uppercase tracking-wider text-neutral-500">
              <tr>
                <th scope="col" className="px-5 py-3 text-left border-b border-neutral-200">
                  Item Bahan
                </th>
                <th scope="col" className="px-4 py-3 text-left border-b border-neutral-200">
                  Kategori
                </th>
                <th scope="col" className="px-4 py-3 text-right border-b border-neutral-200">
                  Stok Sistem
                </th>
                <th scope="col" className="px-4 py-3 text-right border-b border-neutral-200">
                  Stok Fisik Aktual
                </th>
                <th scope="col" className="px-4 py-3 text-right border-b border-neutral-200">
                  Selisih
                </th>
                <th scope="col" className="px-5 py-3 text-right border-b border-neutral-200">
                  Nilai Selisih
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-neutral-500">
                    Memuat daftar bahan baku...
                  </td>
                </tr>
              ) : computedRows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-neutral-500">
                    Belum ada item inventori terdaftar.
                  </td>
                </tr>
              ) : (
                computedRows.map(({ item, diff, hasVariance, varianceValue }) => (
                  <tr
                    key={item.id}
                    className={hasVariance ? "bg-amber-50/40 hover:bg-amber-50/60" : "hover:bg-neutral-50/70"}
                  >
                    <th scope="row" className="px-5 py-3">
                      <div className="font-medium text-neutral-950">{item.nama_item}</div>
                      <div className="text-xs font-mono text-neutral-400">{item.kode_item}</div>
                    </th>
                    <td data-label="Kategori" className="px-4 py-3">
                      <span className="inline-flex px-2 py-0.5 rounded-md text-xs font-medium bg-neutral-100 text-neutral-700 border border-neutral-200 capitalize">
                        {item.kategori}
                      </span>
                    </td>
                    <td data-label="Stok Sistem" className="px-4 py-3 text-right tabular-nums text-neutral-700">
                      {item.formatted_stok || formatStockValue(item.stok_tersedia, item.satuan)}{" "}
                      <span className="text-xs text-neutral-500">{item.satuan}</span>
                    </td>
                    <td data-label="Stok Fisik" className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5 justify-end">
                        <input
                          type="number"
                          min="0"
                          step={item.satuan === "kg" ? "0.001" : "1"}
                          aria-label={`Stok fisik ${item.nama_item}`}
                          value={fisikInputs[item.id] ?? ""}
                          onChange={(e) =>
                            setFisikInputs((prev) => ({ ...prev, [item.id]: e.target.value }))
                          }
                          className="w-28 rounded-lg border-neutral-300 text-right text-sm tabular-nums"
                        />
                        <span className="text-xs text-neutral-500 w-10 text-left">
                          {item.satuan}
                        </span>
                      </div>
                    </td>
                    <td
                      data-label="Selisih"
                      className={`px-4 py-3 text-right tabular-nums font-semibold ${
                        !hasVariance
                          ? "text-neutral-400"
                          : diff > 0
                          ? "text-emerald-700"
                          : "text-red-700"
                      }`}
                    >
                      {!hasVariance
                        ? "0"
                        : `${diff > 0 ? "+" : "-"}${formatStockValue(Math.abs(diff), item.satuan)}`}
                    </td>
                    <td
                      data-label="Nilai Selisih"
                      className={`px-5 py-3 text-right tabular-nums font-medium ${
                        !hasVariance
                          ? "text-neutral-400"
                          : varianceValue > 0
                          ? "text-emerald-700"
                          : "text-red-700"
                      }`}
                    >
                      {!hasVariance
                        ? "-"
                        : `${varianceValue > 0 ? "+Rp " : "-Rp "}${formatRupiahNumber(
                            Math.abs(varianceValue)
                          )}`}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </TableWrapper>
      </form>

      {/* Recent Opname History */}
      <section className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between">
          <h2 id="opname-history-heading" className="text-sm font-semibold text-neutral-950">
            Riwayat Stock Opname Terbaru
          </h2>
          <span className="text-xs text-neutral-500 tabular-nums">{history.length} catatan</span>
        </div>

        <TableWrapper labelledBy="opname-history-heading">
          <table className="data-table responsive-stack text-sm">
            <thead className="bg-neutral-50 text-xs font-semibold uppercase tracking-wider text-neutral-500">
              <tr>
                <th scope="col" className="px-5 py-3 text-left border-b border-neutral-200">
                  Waktu
                </th>
                <th scope="col" className="px-4 py-3 text-left border-b border-neutral-200">
                  Item Bahan
                </th>
                <th scope="col" className="px-4 py-3 text-right border-b border-neutral-200">
                  Selisih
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
              {history.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-neutral-500">
                    Belum ada riwayat penyesuaian stock opname.
                  </td>
                </tr>
              ) : (
                history.map((log) => {
                  const isPos = log.jumlah >= 0;
                  return (
                    <tr key={log.id} className="hover:bg-neutral-50/70">
                      <th scope="row" className="px-5 py-3 tabular-nums text-neutral-700 whitespace-nowrap">
                        {formatDateTime(log.created_at)}
                      </th>
                      <td data-label="Item Bahan" className="px-4 py-3">
                        <div className="font-medium text-neutral-950">
                          {log.inventory_item?.nama_item || "-"}
                        </div>
                        <div className="text-xs font-mono text-neutral-400">
                          {log.inventory_item?.kode_item}
                        </div>
                      </td>
                      <td
                        data-label="Selisih"
                        className={`px-4 py-3 text-right tabular-nums font-semibold ${
                          isPos ? "text-emerald-700" : "text-red-700"
                        }`}
                      >
                        {isPos ? "+" : "-"}
                        {formatStockValue(Math.abs(log.jumlah), log.inventory_item?.satuan)}{" "}
                        <span className="text-xs font-normal text-neutral-500">
                          {log.inventory_item?.satuan}
                        </span>
                      </td>
                      <td data-label="Keterangan" className="px-4 py-3 text-neutral-600">
                        {log.keterangan || "-"}
                      </td>
                      <td data-label="Operator" className="px-5 py-3 text-xs text-neutral-500">
                        {log.user?.name || "Admin"}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </TableWrapper>
      </section>
    </div>
  );
}
