"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { reportService } from "@/services/reportService";
import { ApiError } from "@/services/apiClient";
import type { ExpenseRecord } from "@/types/order";
import type { PaginatedResponse } from "@/types/tenant";
import {
  PaginationBar,
  TableWrapper,
  formatDateShort,
  formatRupiahNumber,
} from "@/components/ui/Table";
import { useAdminPageHeader, useAdminShell } from "@/components/admin/AdminShellContext";

export default function ExpensesIndexPage() {
  const { showSuccess, showError, requestDelete } = useAdminShell();

  const [search, setSearch] = useState("");
  const [kategori, setKategori] = useState("");
  const [dari, setDari] = useState("");
  const [sampai, setSampai] = useState("");
  const [applied, setApplied] = useState({
    search: "",
    kategori: "",
    dari: "",
    sampai: "",
    page: 1,
  });

  const [expenses, setExpenses] = useState<PaginatedResponse<ExpenseRecord> | null>(null);
  const [totalFilteredNominal, setTotalFilteredNominal] = useState(0);
  const [totalFilteredCount, setTotalFilteredCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const headerActions = useMemo(() => {
    const expParams: Record<string, string> = {};
    if (applied.dari) expParams.dari = applied.dari;
    if (applied.sampai) expParams.sampai = applied.sampai;
    return (
      <>
        <a
          href={reportService.getReportExportUrl("expenses", expParams)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-700 text-xs sm:text-sm font-medium transition-colors"
        >
          Export CSV
        </a>
        <Link
          href="/expenses/create"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-white text-xs sm:text-sm font-medium transition-colors"
        >
          + Catat Pengeluaran
        </Link>
      </>
    );
  }, [applied.dari, applied.sampai]);

  useAdminPageHeader(
    "Pengeluaran Operasional & Bahan Baku",
    "Catat dan pantau seluruh biaya belanja bahan, operasional dapur, dan perlengkapan",
    headerActions
  );

  const fetchExpenses = useCallback(async () => {
    try {
      const params: Record<string, string> = { page: String(applied.page) };
      if (applied.search) params.search = applied.search;
      if (applied.kategori) params.kategori = applied.kategori;
      if (applied.dari) params.dari = applied.dari;
      if (applied.sampai) params.sampai = applied.sampai;

      const res = await reportService.getExpenses(params);
      setExpenses(res.expenses);
      setTotalFilteredNominal(res.totalFilteredNominal);
      setTotalFilteredCount(res.totalFilteredCount);
    } catch (err) {
      if (err instanceof ApiError) showError(err.message);
      else showError("Gagal memuat daftar pengeluaran.");
    } finally {
      setLoading(false);
    }
  }, [applied, showError]);

  useEffect(() => {
    let active = true;
    const params: Record<string, string> = { page: String(applied.page) };
    if (applied.search) params.search = applied.search;
    if (applied.kategori) params.kategori = applied.kategori;
    if (applied.dari) params.dari = applied.dari;
    if (applied.sampai) params.sampai = applied.sampai;

    reportService
      .getExpenses(params)
      .then((res) => {
        if (!active) return;
        setExpenses(res.expenses);
        setTotalFilteredNominal(res.totalFilteredNominal);
        setTotalFilteredCount(res.totalFilteredCount);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiError) showError(err.message);
        else showError("Gagal memuat daftar pengeluaran.");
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
    setApplied({ search, kategori, dari, sampai, page: 1 });
  };

  const handleReset = () => {
    setSearch("");
    setKategori("");
    setDari("");
    setSampai("");
    setApplied({ search: "", kategori: "", dari: "", sampai: "", page: 1 });
  };

  const hasFilter = Boolean(
    applied.search || applied.kategori || applied.dari || applied.sampai
  );

  return (
    <>
      {/* Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white border border-neutral-200 rounded-xl p-4">
          <div className="text-xs font-medium uppercase tracking-wider text-neutral-500">
            Total Pengeluaran (Sesuai Filter)
          </div>
          <div className="mt-2 text-2xl font-semibold text-red-700 tabular-nums">
            Rp {formatRupiahNumber(totalFilteredNominal)}
          </div>
        </div>
        <div className="bg-white border border-neutral-200 rounded-xl p-4">
          <div className="text-xs font-medium uppercase tracking-wider text-neutral-500">
            Jumlah Catatan Pengeluaran
          </div>
          <div className="mt-2 text-2xl font-semibold text-neutral-950 tabular-nums">
            {formatRupiahNumber(totalFilteredCount)}{" "}
            <span className="text-sm font-normal text-neutral-500">transaksi</span>
          </div>
        </div>
      </section>

      {/* Filters */}
      <section className="bg-white border border-neutral-200 rounded-xl p-4">
        <form onSubmit={handleFilter} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-4">
            <label htmlFor="search" className="block text-xs font-medium text-neutral-600 mb-1">
              Cari Pengeluaran
            </label>
            <input
              id="search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Contoh: Daging ayam, arang, besek..."
              className="block w-full rounded-lg border-neutral-300 text-sm focus:border-neutral-900 focus:ring-neutral-900"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="kategori" className="block text-xs font-medium text-neutral-600 mb-1">
              Kategori
            </label>
            <select
              id="kategori"
              value={kategori}
              onChange={(e) => setKategori(e.target.value)}
              className="block w-full rounded-lg border-neutral-300 text-sm focus:border-neutral-900 focus:ring-neutral-900"
            >
              <option value="">Semua</option>
              <option value="Bahan Baku">Bahan Baku</option>
              <option value="Operasional">Operasional</option>
              <option value="Perlengkapan">Perlengkapan</option>
              <option value="Lainnya">Lainnya</option>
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

      {/* Expenses Table */}
      <section className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between">
          <h2 id="expenses-table-heading" className="text-sm font-semibold text-neutral-950">
            Daftar Pengeluaran
          </h2>
          <span className="text-xs text-neutral-500 tabular-nums">
            {expenses?.total ?? 0} catatan
          </span>
        </div>

        <TableWrapper labelledBy="expenses-table-heading">
          <table className="data-table responsive-stack text-sm">
            <thead className="bg-neutral-50 text-xs font-semibold uppercase tracking-wider text-neutral-500">
              <tr>
                <th scope="col" className="px-5 py-3 text-left border-b border-neutral-200">
                  Pengeluaran
                </th>
                <th scope="col" className="px-4 py-3 text-left border-b border-neutral-200">
                  Tanggal
                </th>
                <th scope="col" className="px-4 py-3 text-left border-b border-neutral-200">
                  Kategori
                </th>
                <th scope="col" className="px-4 py-3 text-right border-b border-neutral-200">
                  Nominal
                </th>
                <th scope="col" className="px-5 py-3 text-right border-b border-neutral-200">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {loading && !expenses ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-neutral-500">
                    Memuat data pengeluaran...
                  </td>
                </tr>
              ) : !expenses || expenses.data.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center">
                    <p className="text-sm font-medium text-neutral-900">
                      Belum ada catatan pengeluaran operasional
                    </p>
                    <p className="text-xs text-neutral-500 mt-1 mb-4">
                      Catat belanja bahan baku, arang, atau operasional harian agar laporan laba bersih akurat.
                    </p>
                    <Link
                      href="/expenses/create"
                      className="inline-flex items-center px-3.5 py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-medium transition-colors"
                    >
                      + Catat Pengeluaran Pertama
                    </Link>
                  </td>
                </tr>
              ) : (
                expenses.data.map((expense) => (
                  <tr key={expense.id} className="hover:bg-neutral-50/70">
                    <th scope="row" className="px-5 py-3.5">
                      <div className="font-medium text-neutral-950">{expense.nama_pengeluaran}</div>
                      {expense.keterangan && (
                        <div className="text-xs text-neutral-400 truncate max-w-md">
                          {expense.keterangan}
                        </div>
                      )}
                    </th>
                    <td
                      data-label="Tanggal"
                      className="px-4 py-3.5 tabular-nums text-neutral-600 whitespace-nowrap"
                    >
                      {formatDateShort(expense.tanggal_pengeluaran)}
                    </td>
                    <td data-label="Kategori" className="px-4 py-3.5">
                      <span className="inline-flex px-2 py-0.5 rounded-md text-xs font-medium bg-neutral-100 text-neutral-700 border border-neutral-200">
                        {expense.kategori}
                      </span>
                    </td>
                    <td
                      data-label="Nominal"
                      className="px-4 py-3.5 text-right tabular-nums font-semibold text-red-700 whitespace-nowrap"
                    >
                      Rp {formatRupiahNumber(expense.nominal)}
                    </td>
                    <td data-label="Aksi" className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <Link
                          href={`/expenses/${expense.id}/edit`}
                          className="px-2.5 py-1.5 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-800 text-xs font-medium transition-colors"
                        >
                          Edit
                        </Link>
                        <button
                          type="button"
                          onClick={() =>
                            requestDelete({
                              message: `Hapus catatan pengeluaran '${
                                expense.nama_pengeluaran
                              }' sebesar Rp ${formatRupiahNumber(expense.nominal)}?`,
                              onConfirm: async () => {
                                try {
                                  const res = await reportService.deleteExpense(expense.id);
                                  showSuccess(res.message);
                                  await fetchExpenses();
                                } catch (err) {
                                  if (err instanceof ApiError) showError(err.message);
                                  else showError("Gagal menghapus catatan pengeluaran.");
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

        {expenses && (
          <PaginationBar
            currentPage={expenses.current_page}
            lastPage={expenses.last_page}
            total={expenses.total}
            perPage={expenses.per_page}
            onPageChange={(p) => setApplied((prev) => ({ ...prev, page: p }))}
          />
        )}
      </section>
    </>
  );
}
