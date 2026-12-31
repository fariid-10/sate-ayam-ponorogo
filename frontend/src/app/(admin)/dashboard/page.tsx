"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { reportService } from "@/services/reportService";
import { ApiError } from "@/services/apiClient";
import type { DashboardData } from "@/types/order";
import RevenueChart from "@/components/admin/RevenueChart";
import DashboardBusinessInsights from "@/components/admin/DashboardBusinessInsights";
import TransactionTable from "@/components/admin/TransactionTable";
import { useAdminPageHeader, useAdminShell } from "@/components/admin/AdminShellContext";
import { formatRupiahNumber } from "@/components/ui/Table";

export default function AdminDashboardPage() {
  const { showError } = useAdminShell();
  const [selectedYear, setSelectedYear] = useState<number | undefined>(undefined);
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    reportService
      .getDashboard(selectedYear)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiError) {
          showError(err.message);
        } else {
          showError("Gagal memuat data analitik dashboard.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedYear, showError]);

  const headerActions = useMemo(() => {
    return (
      <div className="flex items-center gap-2">
        {data && (
          <>
            <label htmlFor="dashboard-year" className="sr-only">
              Pilih Tahun Analitik
            </label>
            <select
              id="dashboard-year"
              name="year"
              value={data.currentYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="rounded-lg border-neutral-300 bg-white text-xs sm:text-sm font-medium text-neutral-800 !py-1.5 !pl-3 !pr-8 focus:border-neutral-900 focus:ring-neutral-900 tabular-nums"
            >
              {data.availableYears.map((yr) => (
                <option key={yr} value={yr}>
                  Tahun {yr}
                </option>
              ))}
            </select>
          </>
        )}
        <Link
          href="/reports"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-white text-xs sm:text-sm font-medium transition-colors"
        >
          Laporan &amp; Export
        </Link>
      </div>
    );
  }, [data]);

  useAdminPageHeader(
    "Dashboard Analitik & Operasional",
    `Ringkasan performa keuangan, tren penjualan, dan ketersediaan stok — ${
      data?.currentMonthLabel || ""
    }`,
    headerActions
  );

  if (loading && !data) {
    return (
      <div className="bg-white border border-neutral-200 rounded-xl p-10 text-center text-sm text-neutral-500">
        Memuat ringkasan analitik dan grafik penjualan...
      </div>
    );
  }

  if (!data) {
    return null;
  }

  const profitMargin =
    data.pemasukanBulanIni > 0
      ? Math.round((data.labaBersihBulanIni / data.pemasukanBulanIni) * 1000) / 10
      : 0;

  const formatDelta = (delta: number) => {
    const sign = delta >= 0 ? "+" : "";
    return `${sign}${delta.toLocaleString("id-ID", {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    })}%`;
  };

  const hasInventory = data.allInventorySnapshot.length > 0;
  const hasSales = data.recentSales.length > 0;
  const showOnboarding = !hasInventory || !hasSales;
  const activeOrders = data.activeOnlineOrdersCount ?? 0;

  return (
    <>
      {/* Panduan Mulai Cepat (Muncul otomatis jika database masih kosong) */}
      {showOnboarding && (
        <section className="bg-white border border-neutral-200 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-neutral-950">
                Panduan Mulai Cepat
              </h2>
              <p className="text-xs text-neutral-500 mt-0.5">
                Ikuti urutan langkah berikut untuk menyiapkan data usaha, pembayaran, dan tampilan website Anda.
              </p>
            </div>
            <Link
              href="/settings"
              className="px-3 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-medium"
            >
              Atur Pembayaran (QRIS)
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <Link
              href="/cms"
              className="p-3.5 rounded-lg border border-neutral-200 hover:border-neutral-900 bg-neutral-50/70 transition-colors"
            >
              <div className="flex items-center justify-between text-xs font-semibold text-neutral-950 mb-1">
                <span>1. Website, Lokasi &amp; WA</span>
                <span className="text-[11px] font-normal text-neutral-500">Siap</span>
              </div>
              <p className="text-xs text-neutral-500">
                Atur nomor WA, peta lokasi, teks halaman utama, dan artikel.
              </p>
            </Link>

            <Link
              href="/inventory/create"
              className="p-3.5 rounded-lg border border-neutral-200 hover:border-neutral-900 bg-neutral-50/70 transition-colors"
            >
              <div className="flex items-center justify-between text-xs font-semibold text-neutral-950 mb-1">
                <span>2. Input Stok Bahan</span>
                <span
                  className={`text-[11px] font-medium ${
                    hasInventory ? "text-emerald-700" : "text-neutral-500"
                  }`}
                >
                  {hasInventory ? "Terisi" : "Belum"}
                </span>
              </div>
              <p className="text-xs text-neutral-500">
                Daftarkan tusukan sate, bumbu kacang, dan kemasan besek.
              </p>
            </Link>

            <Link
              href="/products/create"
              className="p-3.5 rounded-lg border border-neutral-200 hover:border-neutral-900 bg-neutral-50/70 transition-colors"
            >
              <div className="flex items-center justify-between text-xs font-semibold text-neutral-950 mb-1">
                <span>3. Buat Menu &amp; Resep</span>
                <span className="text-[11px] font-normal text-neutral-500">Opsional</span>
              </div>
              <p className="text-xs text-neutral-500">
                Hubungkan menu jual dengan takaran bahan agar stok terpotong otomatis.
              </p>
            </Link>

            <Link
              href="/sales/create"
              className="p-3.5 rounded-lg border border-neutral-200 hover:border-neutral-900 bg-neutral-50/70 transition-colors"
            >
              <div className="flex items-center justify-between text-xs font-semibold text-neutral-950 mb-1">
                <span>4. Catat Penjualan</span>
                <span
                  className={`text-[11px] font-medium ${
                    hasSales ? "text-emerald-700" : "text-neutral-500"
                  }`}
                >
                  {hasSales ? "Aktif" : "Belum"}
                </span>
              </div>
              <p className="text-xs text-neutral-500">
                Catat transaksi harian langsung dari panel penjualan.
              </p>
            </Link>
          </div>
        </section>
      )}

      {/* Today's Operational Pulse */}
      <section
        aria-label="Ringkasan Operasional Hari Ini"
        className="bg-white border border-neutral-200 rounded-xl p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-neutral-100">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-700">
              Operasional Hari Ini
            </h2>
          </div>
          {data.activeShift ? (
            <Link
              href="/shifts"
              className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full font-medium hover:bg-emerald-100 transition-colors"
            >
              Shift aktif: {data.activeShift.user?.name || "Kasir"} &rarr;
            </Link>
          ) : (
            <Link
              href="/shifts"
              className="text-xs text-neutral-500 hover:text-neutral-900 transition-colors"
            >
              Belum ada shift kasir aktif &rarr;
            </Link>
          )}
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <div className="text-xs text-neutral-500">Omzet Hari Ini</div>
            <div className="mt-1 text-lg sm:text-xl font-semibold text-neutral-950 tabular-nums">
              Rp {formatRupiahNumber(data.todayIncome)}
            </div>
          </div>
          <div>
            <div className="text-xs text-neutral-500">Transaksi Hari Ini</div>
            <div className="mt-1 text-lg sm:text-xl font-semibold text-neutral-950 tabular-nums">
              {formatRupiahNumber(data.todayTxCount)}{" "}
              <span className="text-xs font-normal text-neutral-500">invoice</span>
            </div>
          </div>
          <div>
            <div className="text-xs text-neutral-500">Item / Porsi Terjual</div>
            <div className="mt-1 text-lg sm:text-xl font-semibold text-neutral-950 tabular-nums">
              {formatRupiahNumber(data.todaySkewersSold)}{" "}
              <span className="text-xs font-normal text-neutral-500">item</span>
            </div>
          </div>
          <div>
            <div className="text-xs text-neutral-500">Pesanan Online Aktif</div>
            <div className="mt-1 flex items-baseline gap-2">
              <span
                className={`text-lg sm:text-xl font-semibold tabular-nums ${
                  activeOrders > 0 ? "text-amber-700" : "text-neutral-950"
                }`}
              >
                {activeOrders}
              </span>
              <Link
                href="/online-orders"
                className="text-xs font-medium text-neutral-600 hover:text-neutral-950 underline-offset-4 hover:underline"
              >
                Pantau &rarr;
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* KPI Cards (Clean Light Professional) */}
      <section
        aria-label="Indikator Kinerja Utama"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        {/* KPI 1: Pemasukan Bulan Ini */}
        <div className="bg-white border border-neutral-200 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-neutral-500">
              Pemasukan Bulan Ini
            </span>
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-neutral-100 text-neutral-700">
              <svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.75}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M2.25 18L9 11.25l4.306 4.307a11.95 11.95 0 015.814-5.519l2.74-1.22m0 0l-5.94-2.28m5.94 2.28l-2.28 5.941"
                />
              </svg>
            </span>
          </div>
          <div className="mt-3 text-2xl font-semibold tracking-tight text-neutral-950 tabular-nums">
            Rp {formatRupiahNumber(data.pemasukanBulanIni)}
          </div>
          <div className="mt-2 flex items-center gap-2 text-xs">
            {data.pemasukanDelta !== null ? (
              <>
                <span
                  className={`inline-flex items-center font-medium tabular-nums ${
                    data.pemasukanDelta >= 0 ? "text-emerald-700" : "text-red-700"
                  }`}
                >
                  {formatDelta(data.pemasukanDelta)}
                </span>
                <span className="text-neutral-500">vs bulan lalu</span>
              </>
            ) : (
              <span className="text-neutral-500">Periode {data.currentMonthLabel}</span>
            )}
          </div>
        </div>

        {/* KPI 2: Pengeluaran Bulan Ini */}
        <div className="bg-white border border-neutral-200 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-neutral-500">
              Pengeluaran Bulan Ini
            </span>
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-neutral-100 text-neutral-700">
              <svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.75}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M2.25 6L9 12.75l4.286-4.286a11.948 11.948 0 014.306 6.43l.776 2.898m0 0l3.182-5.511m-3.182 5.51l-5.511-3.181"
                />
              </svg>
            </span>
          </div>
          <div className="mt-3 text-2xl font-semibold tracking-tight text-neutral-950 tabular-nums">
            Rp {formatRupiahNumber(data.pengeluaranBulanIni)}
          </div>
          <div className="mt-2 flex items-center gap-2 text-xs">
            {data.pengeluaranDelta !== null ? (
              <>
                <span
                  className={`inline-flex items-center font-medium tabular-nums ${
                    data.pengeluaranDelta <= 0 ? "text-emerald-700" : "text-red-700"
                  }`}
                >
                  {formatDelta(data.pengeluaranDelta)}
                </span>
                <span className="text-neutral-500">vs bulan lalu</span>
              </>
            ) : (
              <span className="text-neutral-500">Operasional &amp; bahan baku</span>
            )}
          </div>
        </div>

        {/* KPI 3: Laba Bersih */}
        <div className="bg-white border border-neutral-200 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-neutral-500">
              Laba Bersih
            </span>
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-neutral-100 text-neutral-700">
              <svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.75}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </span>
          </div>
          <div
            className={`mt-3 text-2xl font-semibold tracking-tight tabular-nums ${
              data.labaBersihBulanIni < 0 ? "text-red-700" : "text-neutral-950"
            }`}
          >
            {data.labaBersihBulanIni < 0 ? "-Rp " : "Rp "}
            {formatRupiahNumber(Math.abs(data.labaBersihBulanIni))}
          </div>
          <div className="mt-2 flex items-center gap-2 text-xs">
            <span
              className={`font-medium tabular-nums ${
                profitMargin >= 0 ? "text-emerald-700" : "text-red-700"
              }`}
            >
              Margin{" "}
              {profitMargin.toLocaleString("id-ID", {
                minimumFractionDigits: 1,
                maximumFractionDigits: 1,
              })}
              %
            </span>
            {data.labaDelta !== null && (
              <>
                <span className="text-neutral-300">&middot;</span>
                <span className="text-neutral-500 tabular-nums">
                  {formatDelta(data.labaDelta)} MoM
                </span>
              </>
            )}
          </div>
        </div>

        {/* KPI 4: Item Stok Menipis */}
        <div
          className={`bg-white border ${
            data.lowStockCount > 0 ? "border-red-200" : "border-neutral-200"
          } rounded-xl p-5`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-neutral-500">
              Stok Menipis
            </span>
            <span
              className={`inline-flex items-center justify-center w-8 h-8 rounded-lg ${
                data.lowStockCount > 0
                  ? "bg-red-50 text-red-700"
                  : "bg-neutral-100 text-neutral-700"
              }`}
            >
              <svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.75}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
                />
              </svg>
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span
              className={`text-2xl font-semibold tracking-tight tabular-nums ${
                data.lowStockCount > 0 ? "text-red-700" : "text-neutral-950"
              }`}
            >
              {data.lowStockCount}
            </span>
            <span className="text-sm text-neutral-500">item kritis</span>
          </div>
          <div className="mt-2 text-xs">
            {data.lowStockCount > 0 ? (
              <Link
                href="/inventory?status=low"
                className="font-medium text-red-700 hover:text-red-800 underline-offset-4 hover:underline"
              >
                Segera lakukan restock &rarr;
              </Link>
            ) : (
              <span className="font-medium text-neutral-600">
                Seluruh stok di atas batas minimum
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Main Charts Section (Chart.js Clean Light) */}
      <RevenueChart
        currentYear={data.currentYear}
        chartData={data.chartData}
        insights={data.insights}
      />

      {/* Payment Breakdown & Top Products */}
      <DashboardBusinessInsights
        currentMonthLabel={data.currentMonthLabel}
        paymentBreakdown={data.paymentBreakdown}
        topProducts={data.topProducts}
      />

      {/* Operational Snapshot Row */}
      <TransactionTable
        allInventorySnapshot={data.allInventorySnapshot}
        recentSales={data.recentSales}
      />
    </>
  );
}
