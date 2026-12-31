"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { orderService } from "@/services/orderService";
import { reportService } from "@/services/reportService";
import { ApiError } from "@/services/apiClient";
import type { SaleRecord } from "@/types/order";
import type { PaginatedResponse } from "@/types/tenant";
import {
  PaginationBar,
  TableWrapper,
  formatDateShort,
  formatRupiahNumber,
} from "@/components/ui/Table";
import { useAdminPageHeader, useAdminShell } from "@/components/admin/AdminShellContext";

export default function SalesIndexPage() {
  const { showError } = useAdminShell();

  const [search, setSearch] = useState("");
  const [metodePembayaran, setMetodePembayaran] = useState("");
  const [dari, setDari] = useState("");
  const [sampai, setSampai] = useState("");
  const [applied, setApplied] = useState({
    search: "",
    metode_pembayaran: "",
    dari: "",
    sampai: "",
    page: 1,
  });

  const [sales, setSales] = useState<PaginatedResponse<SaleRecord> | null>(null);
  const [totalFilteredRevenue, setTotalFilteredRevenue] = useState(0);
  const [totalFilteredCount, setTotalFilteredCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const headerActions = useMemo(() => {
    const expParams: Record<string, string> = {};
    if (applied.dari) expParams.dari = applied.dari;
    if (applied.sampai) expParams.sampai = applied.sampai;
    return (
      <>
        <a
          href={reportService.getReportExportUrl("sales", expParams)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-700 text-xs sm:text-sm font-medium transition-colors"
        >
          Export CSV
        </a>
        <Link
          href="/sales/create"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-white text-xs sm:text-sm font-medium transition-colors"
        >
          + Catat Penjualan
        </Link>
      </>
    );
  }, [applied.dari, applied.sampai]);

  useAdminPageHeader(
    "Transaksi Penjualan & Pemasukan",
    "Catatan omzet harian bersifat permanen dengan pemotongan stok bahan otomatis berbasis komposisi produk",
    headerActions
  );

  useEffect(() => {
    let active = true;
    const params: Record<string, string> = { page: String(applied.page) };
    if (applied.search) params.search = applied.search;
    if (applied.metode_pembayaran) params.metode_pembayaran = applied.metode_pembayaran;
    if (applied.dari) params.dari = applied.dari;
    if (applied.sampai) params.sampai = applied.sampai;

    orderService
      .getSales(params)
      .then((res) => {
        if (!active) return;
        setSales(res.sales);
        setTotalFilteredRevenue(res.totalFilteredRevenue);
        setTotalFilteredCount(res.totalFilteredCount);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiError) showError(err.message);
        else showError("Gagal memuat riwayat transaksi penjualan.");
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
      search,
      metode_pembayaran: metodePembayaran,
      dari,
      sampai,
      page: 1,
    });
  };

  const handleReset = () => {
    setSearch("");
    setMetodePembayaran("");
    setDari("");
    setSampai("");
    setApplied({ search: "", metode_pembayaran: "", dari: "", sampai: "", page: 1 });
  };

  const hasFilter = Boolean(
    applied.search || applied.metode_pembayaran || applied.dari || applied.sampai
  );

  return (
    <>
      {/* Filtered Summary */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white border border-neutral-200 rounded-xl p-4">
          <div className="text-xs font-medium uppercase tracking-wider text-neutral-500">
            Total Pemasukan (Sesuai Filter)
          </div>
          <div className="mt-2 text-2xl font-semibold text-neutral-950 tabular-nums">
            Rp {formatRupiahNumber(totalFilteredRevenue)}
          </div>
        </div>
        <div className="bg-white border border-neutral-200 rounded-xl p-4">
          <div className="text-xs font-medium uppercase tracking-wider text-neutral-500">
            Jumlah Transaksi
          </div>
          <div className="mt-2 text-2xl font-semibold text-neutral-950 tabular-nums">
            {formatRupiahNumber(totalFilteredCount)}{" "}
            <span className="text-sm font-normal text-neutral-500">invoice</span>
          </div>
        </div>
      </section>

      {/* Filters */}
      <section className="bg-white border border-neutral-200 rounded-xl p-4">
        <form onSubmit={handleFilter} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-4">
            <label htmlFor="search" className="block text-xs font-medium text-neutral-600 mb-1">
              Cari Invoice / Catatan
            </label>
            <input
              id="search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Contoh: INV-2026..."
              className="block w-full rounded-lg border-neutral-300 text-sm focus:border-neutral-900 focus:ring-neutral-900"
            />
          </div>
          <div className="sm:col-span-2">
            <label
              htmlFor="metode_pembayaran"
              className="block text-xs font-medium text-neutral-600 mb-1"
            >
              Metode
            </label>
            <select
              id="metode_pembayaran"
              value={metodePembayaran}
              onChange={(e) => setMetodePembayaran(e.target.value)}
              className="block w-full rounded-lg border-neutral-300 text-sm focus:border-neutral-900 focus:ring-neutral-900"
            >
              <option value="">Semua</option>
              <option value="Tunai">Tunai</option>
              <option value="QRIS">QRIS</option>
              <option value="Transfer">Transfer</option>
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
              className="block w-full rounded-lg border-neutral-300 text-sm tabular-nums focus:border-neutral-900 focus:ring-neutral-900"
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
              className="block w-full rounded-lg border-neutral-300 text-sm tabular-nums focus:border-neutral-900 focus:ring-neutral-900"
            />
          </div>
          <div className="sm:col-span-2 flex gap-2">
            <button
              type="submit"
              className="flex-1 px-3 py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-white text-sm font-medium transition-colors"
            >
              Filter
            </button>
            {hasFilter && (
              <button
                type="button"
                onClick={handleReset}
                className="px-3 py-2 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-700 text-sm font-medium transition-colors"
              >
                Reset
              </button>
            )}
          </div>
        </form>
      </section>

      {/* Sales Table (Read-Only after creation) */}
      <section className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-neutral-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <h2 id="sales-table-heading" className="text-sm font-semibold text-neutral-950">
              Riwayat Transaksi Penjualan
            </h2>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-neutral-100 text-neutral-600 border border-neutral-200">
              <svg
                className="w-3 h-3 text-neutral-500"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z"
                />
              </svg>
              Terkunci (Permanen)
            </span>
          </div>
          <span className="text-xs text-neutral-500 tabular-nums">
            Halaman {sales?.current_page ?? 1} dari {sales?.last_page ?? 1}
          </span>
        </div>

        <TableWrapper labelledBy="sales-table-heading">
          <table className="data-table responsive-stack text-sm">
            <thead className="bg-neutral-50 text-xs font-semibold uppercase tracking-wider text-neutral-500">
              <tr>
                <th scope="col" className="px-5 py-3 text-left border-b border-neutral-200">
                  Nomor Invoice
                </th>
                <th scope="col" className="px-4 py-3 text-left border-b border-neutral-200">
                  Tanggal
                </th>
                <th scope="col" className="px-4 py-3 text-left border-b border-neutral-200">
                  Ringkasan Item
                </th>
                <th scope="col" className="px-4 py-3 text-left border-b border-neutral-200">
                  Metode
                </th>
                <th scope="col" className="px-5 py-3 text-right border-b border-neutral-200">
                  Total Pemasukan
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {loading && !sales ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-neutral-500">
                    Memuat riwayat penjualan...
                  </td>
                </tr>
              ) : !sales || sales.data.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center">
                    <p className="text-sm font-medium text-neutral-900">
                      Belum ada transaksi penjualan tercatat
                    </p>
                    <p className="text-xs text-neutral-500 mt-1 mb-4">
                      Catat transaksi penjualan harian dengan pemotongan stok bahan baku otomatis.
                    </p>
                    <Link
                      href="/sales/create"
                      className="inline-flex items-center px-3.5 py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-medium transition-colors"
                    >
                      + Catat Transaksi Pertama
                    </Link>
                  </td>
                </tr>
              ) : (
                sales.data.map((sale) => (
                  <tr key={sale.id} className="hover:bg-neutral-50/70">
                    <th scope="row" className="px-5 py-3.5">
                      <Link
                        href={`/sales/${sale.id}`}
                        className="font-mono text-xs font-semibold text-neutral-950 underline decoration-neutral-300 underline-offset-2 hover:decoration-neutral-950"
                      >
                        {sale.nomor_invoice}
                      </Link>
                      <div className="text-xs text-neutral-400">{sale.user?.name || "Admin"}</div>
                    </th>
                    <td
                      data-label="Tanggal"
                      className="px-4 py-3.5 tabular-nums text-neutral-600 whitespace-nowrap"
                    >
                      {formatDateShort(sale.tanggal_transaksi)}
                    </td>
                    <td data-label="Item Terjual" className="px-4 py-3.5">
                      <div className="text-xs text-neutral-700 space-y-0.5">
                        {sale.items.slice(0, 2).map((item) => (
                          <div key={item.id}>
                            <span className="font-semibold tabular-nums">{item.qty_terjual}x</span>{" "}
                            {item.product?.nama_produk || "Produk"}
                          </div>
                        ))}
                        {sale.items.length > 2 && (
                          <div className="text-neutral-400">
                            +{sale.items.length - 2} item lainnya
                          </div>
                        )}
                      </div>
                    </td>
                    <td data-label="Metode" className="px-4 py-3.5">
                      <span className="inline-flex px-2 py-0.5 rounded-md text-xs font-medium bg-neutral-100 text-neutral-700 border border-neutral-200">
                        {sale.metode_pembayaran}
                      </span>
                    </td>
                    <td
                      data-label="Total Pemasukan"
                      className="px-5 py-3.5 text-right tabular-nums font-semibold text-emerald-700 whitespace-nowrap"
                    >
                      Rp {formatRupiahNumber(sale.total_pemasukan)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </TableWrapper>

        {sales && (
          <PaginationBar
            currentPage={sales.current_page}
            lastPage={sales.last_page}
            total={sales.total}
            perPage={sales.per_page}
            onPageChange={(p) => setApplied((prev) => ({ ...prev, page: p }))}
          />
        )}
      </section>
    </>
  );
}
