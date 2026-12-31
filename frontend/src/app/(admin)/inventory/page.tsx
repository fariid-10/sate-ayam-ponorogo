"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { reportService } from "@/services/reportService";
import { ApiError } from "@/services/apiClient";
import type { InventoryItem, InventorySummary } from "@/types/product";
import type { PaginatedResponse } from "@/types/tenant";
import Modal from "@/components/ui/Modal";
import {
  PaginationBar,
  TableWrapper,
  formatRupiahNumber,
  formatStockValue,
} from "@/components/ui/Table";
import { useAdminPageHeader, useAdminShell } from "@/components/admin/AdminShellContext";

function InventoryPageContent() {
  const searchParams = useSearchParams();
  const { showSuccess, showError, requestDelete, refreshAuth } = useAdminShell();

  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [kategori, setKategori] = useState(searchParams.get("kategori") || "");
  const [status, setStatus] = useState(searchParams.get("status") || "");
  const [appliedFilters, setAppliedFilters] = useState({
    search: searchParams.get("search") || "",
    kategori: searchParams.get("kategori") || "",
    status: searchParams.get("status") || "",
    page: 1,
  });

  const [items, setItems] = useState<PaginatedResponse<InventoryItem> | null>(null);
  const [summary, setSummary] = useState<InventorySummary>({
    total_items: 0,
    low_stock_count: 0,
    total_tusukan: 0,
    estimasi_nilai: 0,
  });
  const [loading, setLoading] = useState(true);

  const [adjustItem, setAdjustItem] = useState<InventoryItem | null>(null);
  const [jenisMutasi, setJenisMutasi] = useState("produksi_dapur");
  const [jumlahMutasi, setJumlahMutasi] = useState("");
  const [keteranganMutasi, setKeteranganMutasi] = useState("");
  const [recordExpense, setRecordExpense] = useState(false);
  const [expenseNominal, setExpenseNominal] = useState("");
  const [submittingAdjust, setSubmittingAdjust] = useState(false);

  const headerActions = useMemo(
    () => (
      <>
        <Link
          href="/stock-logs"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-700 text-xs sm:text-sm font-medium transition-colors"
        >
          Riwayat Mutasi
        </Link>
        <Link
          href="/inventory/create"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-white text-xs sm:text-sm font-medium transition-colors"
        >
          + Item Baru
        </Link>
      </>
    ),
    []
  );

  useAdminPageHeader(
    "Stok Bahan & Tusukan",
    "Kelola persediaan fisik tusukan, bumbu, kemasan, serta input produksi dapur harian",
    headerActions
  );

  const fetchInventory = useCallback(async () => {
    try {
      const params: Record<string, string> = { page: String(appliedFilters.page) };
      if (appliedFilters.search) params.search = appliedFilters.search;
      if (appliedFilters.kategori) params.kategori = appliedFilters.kategori;
      if (appliedFilters.status) params.status = appliedFilters.status;

      const res = await reportService.getInventory(params);
      setItems(res.items);
      setSummary(res.summary);
    } catch (err) {
      if (err instanceof ApiError) showError(err.message);
      else showError("Gagal memuat daftar stok.");
    } finally {
      setLoading(false);
    }
  }, [appliedFilters, showError]);

  useEffect(() => {
    let active = true;
    const params: Record<string, string> = { page: String(appliedFilters.page) };
    if (appliedFilters.search) params.search = appliedFilters.search;
    if (appliedFilters.kategori) params.kategori = appliedFilters.kategori;
    if (appliedFilters.status) params.status = appliedFilters.status;

    reportService
      .getInventory(params)
      .then((res) => {
        if (!active) return;
        setItems(res.items);
        setSummary(res.summary);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiError) showError(err.message);
        else showError("Gagal memuat daftar stok.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [appliedFilters, showError]);

  const handleFilterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAppliedFilters({ search, kategori, status, page: 1 });
  };

  const handleResetFilters = () => {
    setSearch("");
    setKategori("");
    setStatus("");
    setAppliedFilters({ search: "", kategori: "", status: "", page: 1 });
  };

  const hasActiveFilter = Boolean(
    appliedFilters.search || appliedFilters.kategori || appliedFilters.status
  );

  const openAdjustModal = (item: InventoryItem) => {
    setAdjustItem(item);
    setJenisMutasi(item.kategori === "tusukan" ? "produksi_dapur" : "masuk");
    setJumlahMutasi("");
    setKeteranganMutasi("");
    setRecordExpense(false);
    setExpenseNominal("");
  };

  const handleAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustItem || submittingAdjust) return;
    setSubmittingAdjust(true);
    try {
      const qtyNum = Number(jumlahMutasi);
      const parsedNominal = Number(expenseNominal);
      const autoNominal = Math.round(qtyNum * adjustItem.harga_modal_per_satuan);

      const res = await reportService.adjustStock(adjustItem.id, {
        jenis_mutasi: jenisMutasi,
        jumlah: qtyNum,
        keterangan: keteranganMutasi || undefined,
        record_expense: jenisMutasi === "masuk" ? recordExpense : false,
        expense_nominal:
          jenisMutasi === "masuk" && recordExpense
            ? parsedNominal > 0
              ? parsedNominal
              : autoNominal
            : undefined,
      });
      setAdjustItem(null);
      showSuccess(res.message);
      await Promise.all([fetchInventory(), refreshAuth()]);
    } catch (err) {
      setAdjustItem(null);
      if (err instanceof ApiError) {
        showError(err.message, err.errors ? err.allMessages() : []);
      } else {
        showError("Gagal menyimpan mutasi stok.");
      }
    } finally {
      setSubmittingAdjust(false);
    }
  };

  const presets =
    adjustItem?.satuan === "tusuk"
      ? [500, 1000, 2000]
      : adjustItem?.satuan === "kg"
      ? [5, 10, 25]
      : [25, 100, 250];

  return (
    <>
      {/* Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-neutral-200 rounded-xl p-4">
          <div className="text-xs font-medium uppercase tracking-wider text-neutral-500">
            Total Jenis Bahan
          </div>
          <div className="mt-2 text-2xl font-semibold text-neutral-950 tabular-nums">
            {summary.total_items}
          </div>
        </div>
        <div
          className={`bg-white border ${
            summary.low_stock_count > 0 ? "border-red-200" : "border-neutral-200"
          } rounded-xl p-4`}
        >
          <div className="text-xs font-medium uppercase tracking-wider text-neutral-500">
            Peringatan Stok Menipis
          </div>
          <div
            className={`mt-2 text-2xl font-semibold tabular-nums ${
              summary.low_stock_count > 0 ? "text-red-700" : "text-neutral-950"
            }`}
          >
            {summary.low_stock_count}{" "}
            <span className="text-sm font-normal text-neutral-500">item</span>
          </div>
        </div>
        <div className="bg-white border border-neutral-200 rounded-xl p-4">
          <div className="text-xs font-medium uppercase tracking-wider text-neutral-500">
            Total Tusukan Siap Jual
          </div>
          <div className="mt-2 text-2xl font-semibold text-neutral-950 tabular-nums">
            {formatRupiahNumber(summary.total_tusukan)}{" "}
            <span className="text-sm font-normal text-neutral-500">tusuk</span>
          </div>
        </div>
        <div className="bg-white border border-neutral-200 rounded-xl p-4">
          <div className="text-xs font-medium uppercase tracking-wider text-neutral-500">
            Estimasi Nilai Persediaan
          </div>
          <div className="mt-2 text-2xl font-semibold text-neutral-950 tabular-nums">
            Rp {formatRupiahNumber(summary.estimasi_nilai)}
          </div>
        </div>
      </section>

      {/* Filters */}
      <section className="bg-white border border-neutral-200 rounded-xl p-4">
        <form
          onSubmit={handleFilterSubmit}
          className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
        >
          <div className="sm:col-span-5">
            <label htmlFor="search" className="block text-xs font-medium text-neutral-600 mb-1">
              Cari Kode / Nama Item
            </label>
            <input
              id="search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Contoh: SAT-DGG atau Bumbu Kacang..."
              className="block w-full rounded-lg border-neutral-300 text-sm"
            />
          </div>
          <div className="sm:col-span-3">
            <label htmlFor="kategori" className="block text-xs font-medium text-neutral-600 mb-1">
              Kategori
            </label>
            <select
              id="kategori"
              value={kategori}
              onChange={(e) => setKategori(e.target.value)}
              className="block w-full rounded-lg border-neutral-300 text-sm"
            >
              <option value="">Semua Kategori</option>
              <option value="tusukan">Tusukan</option>
              <option value="bumbu">Bumbu</option>
              <option value="kemasan">Kemasan</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="status" className="block text-xs font-medium text-neutral-600 mb-1">
              Status Stok
            </label>
            <select
              id="status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="block w-full rounded-lg border-neutral-300 text-sm"
            >
              <option value="">Semua</option>
              <option value="low">Stok Menipis</option>
            </select>
          </div>
          <div className="sm:col-span-2 flex gap-2">
            <button
              type="submit"
              className="flex-1 px-3 py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-white text-sm font-medium transition-colors"
            >
              Filter
            </button>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-3 py-2 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-600 text-sm font-medium"
              >
                Reset
              </button>
            )}
          </div>
        </form>
      </section>

      {/* Inventory Table */}
      <section className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between">
          <h2 id="inventory-table-heading" className="text-sm font-semibold text-neutral-950">
            Daftar Stok Fisik Bahan &amp; Tusukan
          </h2>
          <span className="text-xs text-neutral-500 tabular-nums">
            {items?.total ?? 0} item terdaftar
          </span>
        </div>

        <TableWrapper labelledBy="inventory-table-heading">
          <table className="data-table responsive-stack text-sm">
            <thead className="bg-neutral-50 text-xs font-semibold uppercase tracking-wider text-neutral-500">
              <tr>
                <th scope="col" className="px-5 py-3 text-left border-b border-neutral-200">
                  Item &amp; Kode
                </th>
                <th scope="col" className="px-4 py-3 text-left border-b border-neutral-200">
                  Kategori
                </th>
                <th scope="col" className="px-4 py-3 text-right border-b border-neutral-200">
                  Stok Tersedia
                </th>
                <th scope="col" className="px-4 py-3 text-right border-b border-neutral-200">
                  Batas Minimum
                </th>
                <th scope="col" className="px-4 py-3 text-right border-b border-neutral-200">
                  Modal / Satuan
                </th>
                <th scope="col" className="px-4 py-3 text-center border-b border-neutral-200">
                  Status
                </th>
                <th scope="col" className="px-5 py-3 text-right border-b border-neutral-200">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {loading && !items ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-neutral-500">
                    Memuat data stok...
                  </td>
                </tr>
              ) : !items || items.data.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-neutral-500">
                    <div>
                      {hasActiveFilter
                        ? "Tidak ada data stok yang sesuai filter."
                        : "Belum ada data bahan baku terdaftar."}
                    </div>
                    {!hasActiveFilter && (
                      <Link
                        href="/inventory/create"
                        className="inline-block mt-3 px-3.5 py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-medium"
                      >
                        + Tambah Bahan Pertama
                      </Link>
                    )}
                  </td>
                </tr>
              ) : (
                items.data.map((item) => (
                  <tr key={item.id} className="hover:bg-neutral-50/80">
                    <th scope="row" className="px-5 py-3.5">
                      <div className="font-medium text-neutral-950">{item.nama_item}</div>
                      <div className="text-xs font-mono text-neutral-400">{item.kode_item}</div>
                    </th>
                    <td data-label="Kategori" className="px-4 py-3.5">
                      <span className="inline-flex px-2 py-0.5 rounded-md text-xs font-medium bg-neutral-100 text-neutral-700 border border-neutral-200 capitalize">
                        {item.kategori}
                      </span>
                    </td>
                    <td
                      data-label="Stok Tersedia"
                      className={`px-4 py-3.5 text-right tabular-nums font-semibold ${
                        item.is_low_stock ? "text-red-700" : "text-neutral-950"
                      }`}
                    >
                      {item.formatted_stok || formatStockValue(item.stok_tersedia, item.satuan)}{" "}
                      <span className="text-xs font-normal text-neutral-500">{item.satuan}</span>
                    </td>
                    <td
                      data-label="Batas Minimum"
                      className="px-4 py-3.5 text-right tabular-nums text-neutral-500"
                    >
                      {item.formatted_minimum || formatStockValue(item.batas_minimum, item.satuan)}{" "}
                      {item.satuan}
                    </td>
                    <td
                      data-label="Modal / Satuan"
                      className="px-4 py-3.5 text-right tabular-nums text-neutral-700"
                    >
                      Rp {formatRupiahNumber(item.harga_modal_per_satuan)}
                    </td>
                    <td data-label="Status" className="px-4 py-3.5 text-center">
                      {item.is_low_stock ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-50 text-red-700 border border-red-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-red-600" />
                          Stok Kritis
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                          Aman
                        </span>
                      )}
                    </td>
                    <td data-label="Aksi" className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() => openAdjustModal(item)}
                          className="px-2.5 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-medium transition-colors"
                        >
                          + Stok / Produksi
                        </button>
                        <Link
                          href={`/inventory/${item.id}/edit`}
                          className="px-2.5 py-1.5 rounded-lg border border-neutral-200 bg-white hover:bg-neutral-50 text-neutral-700 text-xs font-medium transition-colors"
                        >
                          Edit
                        </Link>
                        <button
                          type="button"
                          onClick={() =>
                            requestDelete({
                              message: `Hapus item stok ${item.nama_item} (${item.kode_item}) beserta riwayat lognya?`,
                              onConfirm: async () => {
                                try {
                                  const res = await reportService.deleteInventoryItem(item.id);
                                  showSuccess(res.message);
                                  await fetchInventory();
                                } catch (err) {
                                  if (err instanceof ApiError) showError(err.message);
                                  else showError("Gagal menghapus item stok.");
                                }
                              },
                            })
                          }
                          className="px-2.5 py-1.5 rounded-lg border border-red-200 bg-white hover:bg-red-50 text-red-700 text-xs font-medium transition-colors"
                        >
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </TableWrapper>

        {items && (
          <PaginationBar
            currentPage={items.current_page}
            lastPage={items.last_page}
            total={items.total}
            perPage={items.per_page}
            onPageChange={(p) => setAppliedFilters((prev) => ({ ...prev, page: p }))}
          />
        )}
      </section>

      {/* Native <dialog> Modal: Input Stok Masuk / Produksi Dapur / Rusak */}
      <Modal
        open={Boolean(adjustItem)}
        onClose={() => !submittingAdjust && setAdjustItem(null)}
        labelledBy="adjust-stock-title"
        maxWidthClass="max-w-lg"
      >
        <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between">
          <div>
            <h2 id="adjust-stock-title" className="text-base font-semibold text-neutral-950">
              Input Stok Masuk / Produksi Dapur
            </h2>
            {adjustItem && (
              <p className="text-xs text-neutral-500 mt-0.5">
                {adjustItem.nama_item} ({adjustItem.kode_item}) — Stok saat ini:{" "}
                {adjustItem.formatted_stok ||
                  formatStockValue(adjustItem.stok_tersedia, adjustItem.satuan)}{" "}
                {adjustItem.satuan}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => setAdjustItem(null)}
            aria-label="Tutup dialog"
            className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-800 hover:bg-neutral-100"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleAdjustSubmit} className="p-6 space-y-4">
          <div>
            <label
              htmlFor="adjust-jenis-mutasi"
              className="block text-sm font-medium text-neutral-800 mb-1.5"
            >
              Jenis Mutasi
            </label>
            <select
              id="adjust-jenis-mutasi"
              value={jenisMutasi}
              onChange={(e) => setJenisMutasi(e.target.value)}
              required
              className="block w-full rounded-lg border-neutral-300 text-sm"
            >
              <option value="produksi_dapur">
                Produksi Dapur (+ Tambah Stok Hasil Tusukan/Olahan)
              </option>
              <option value="masuk">Stok Masuk / Pembelian Bahan (+ Tambah Stok)</option>
              <option value="rusak_basi">Rusak / Basi / Sortir (- Kurangi Stok)</option>
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="adjust-jumlah" className="block text-sm font-medium text-neutral-800">
                Jumlah (<span>{adjustItem?.satuan || "unit"}</span>)
              </label>
              <div className="flex items-center gap-1.5">
                {presets.map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setJumlahMutasi(String(val))}
                    className="px-2 py-0.5 rounded bg-neutral-100 hover:bg-neutral-200 text-[11px] font-semibold text-neutral-700 tabular-nums transition-colors"
                  >
                    +{val}
                  </button>
                ))}
              </div>
            </div>
            <input
              id="adjust-jumlah"
              type="number"
              step={adjustItem?.satuan === "kg" ? "0.001" : "1"}
              min="0.001"
              required
              value={jumlahMutasi}
              onChange={(e) => setJumlahMutasi(e.target.value)}
              placeholder="Contoh: 500"
              className="block w-full rounded-lg border-neutral-300 text-sm tabular-nums"
            />
          </div>

          <div>
            <label
              htmlFor="adjust-keterangan"
              className="block text-sm font-medium text-neutral-800 mb-1.5"
            >
              Keterangan (Opsional)
            </label>
            <input
              id="adjust-keterangan"
              type="text"
              maxLength={255}
              value={keteranganMutasi}
              onChange={(e) => setKeteranganMutasi(e.target.value)}
              placeholder="Contoh: Produksi tusukan pagi shift 1"
              className="block w-full rounded-lg border-neutral-300 text-sm"
            />
          </div>

          {jenisMutasi === "masuk" && (
            <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-3.5 space-y-2.5">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={recordExpense}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setRecordExpense(checked);
                    if (checked && adjustItem && !expenseNominal && Number(jumlahMutasi) > 0) {
                      setExpenseNominal(
                        String(Math.round(Number(jumlahMutasi) * adjustItem.harga_modal_per_satuan))
                      );
                    }
                  }}
                  className="mt-0.5 rounded border-neutral-300"
                />
                <span className="text-xs leading-snug text-neutral-700">
                  <strong className="text-neutral-950 block">
                    Catat sekaligus sebagai Pengeluaran Bahan Baku
                  </strong>
                  Menghemat input ganda — otomatis masuk ke halaman Pengeluaran &amp; Laba Rugi.
                </span>
              </label>

              {recordExpense && (
                <div>
                  <label
                    htmlFor="adjust-expense-nominal"
                    className="block text-xs font-medium text-neutral-700 mb-1"
                  >
                    Nominal Pengeluaran (Rp)
                  </label>
                  <input
                    id="adjust-expense-nominal"
                    type="number"
                    min="0"
                    value={expenseNominal}
                    onChange={(e) => setExpenseNominal(e.target.value)}
                    placeholder={
                      adjustItem && Number(jumlahMutasi) > 0
                        ? String(Math.round(Number(jumlahMutasi) * adjustItem.harga_modal_per_satuan))
                        : "Otomatis: jumlah × modal satuan"
                    }
                    className="block w-full rounded-lg border-neutral-300 text-sm tabular-nums"
                  />
                  {adjustItem && Number(jumlahMutasi) > 0 && (
                    <p className="mt-1 text-[11px] text-neutral-500 tabular-nums">
                      Estimasi otomatis: Rp{" "}
                      {formatRupiahNumber(
                        Math.round(Number(jumlahMutasi) * adjustItem.harga_modal_per_satuan)
                      )}{" "}
                      (bisa diubah sesuai harga belanja aktual).
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setAdjustItem(null)}
              className="px-4 py-2 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-700 text-sm font-medium"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submittingAdjust}
              className="px-4 py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 disabled:opacity-50 text-white text-sm font-medium transition-colors"
            >
              {submittingAdjust ? "Menyimpan..." : "Simpan Mutasi Stok"}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}

export default function InventoryIndexPage() {
  return (
    <Suspense
      fallback={
        <div className="bg-white border border-neutral-200 rounded-xl p-10 text-center text-sm text-neutral-500">
          Memuat daftar stok...
        </div>
      }
    >
      <InventoryPageContent />
    </Suspense>
  );
}
