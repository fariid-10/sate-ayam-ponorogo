"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { reportService } from "@/services/reportService";
import { ApiError } from "@/services/apiClient";
import type { PaymentMethod, ReportStatementData, ReportSummaryData } from "@/types/order";
import { TableWrapper, formatRupiahNumber } from "@/components/ui/Table";
import { useAdminPageHeader, useAdminShell } from "@/components/admin/AdminShellContext";
import FinancialReportPrintModal from "@/components/admin/FinancialReportPrintModal";

function toYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDateId(ymd: string): string {
  if (!ymd) return "-";
  const parts = ymd.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return ymd;
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

type PresetKey = "today" | "7d" | "month" | "year";

function getPresetRange(key: PresetKey, ref: Date): { start: string; end: string } {
  const end = toYmd(ref);
  let start = end;
  if (key === "7d") {
    const s = new Date(ref);
    s.setDate(ref.getDate() - 6);
    start = toYmd(s);
  } else if (key === "month") {
    start = toYmd(new Date(ref.getFullYear(), ref.getMonth(), 1));
  } else if (key === "year") {
    start = `${ref.getFullYear()}-01-01`;
  }
  return { start, end };
}

const PRESETS: ReadonlyArray<{ key: PresetKey; label: string }> = [
  { key: "today", label: "Hari Ini" },
  { key: "7d", label: "7 Hari" },
  { key: "month", label: "Bulan Ini" },
  { key: "year", label: "Tahun Ini" },
];

const PAYMENT_BAR_COLOR: Record<PaymentMethod, string> = {
  Tunai: "bg-neutral-900",
  QRIS: "bg-neutral-600",
  Transfer: "bg-neutral-400",
};

function DownloadIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.75}
      stroke="currentColor"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3"
      />
    </svg>
  );
}

function PrinterIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.75}
      stroke="currentColor"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M6.72 13.829c-.24.03-.48.062-.72.096m.72-.096a42.415 42.415 0 0110.56 0m-10.56 0L6.34 18m10.94-4.171c.24.03.48.062.72.096m-.72-.096L17.66 18m0 0l.229 2.523a1.125 1.125 0 01-1.12 1.227H7.231c-.662 0-1.18-.568-1.12-1.227L6.34 18m11.318 0h1.091A2.25 2.25 0 0021 15.75V9.456c0-1.081-.768-2.015-1.837-2.175a48.055 48.055 0 00-1.913-.247M6.34 18H5.25A2.25 2.25 0 013 15.75V9.456c0-1.081.768-2.015 1.837-2.175a48.041 48.041 0 011.913-.247m10.5 0a48.536 48.536 0 00-10.5 0m10.5 0V3.375c0-.621-.504-1.125-1.125-1.125h-8.25c-.621 0-1.125.504-1.125 1.125v3.659M18 10.5h.008v.008H18V10.5zm-3 0h.008v.008H15V10.5z"
      />
    </svg>
  );
}

function CalendarIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.75}
      stroke="currentColor"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5"
      />
    </svg>
  );
}

function EmptyChartIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z"
      />
    </svg>
  );
}

export default function AdminReportsPage() {
  const { showError } = useAdminShell();
  const now = useMemo(() => new Date(), []);
  const firstOfMonth = useMemo(() => toYmd(new Date(now.getFullYear(), now.getMonth(), 1)), [now]);
  const today = useMemo(() => toYmd(now), [now]);

  const [dari, setDari] = useState(firstOfMonth);
  const [sampai, setSampai] = useState(today);
  const [applied, setApplied] = useState({ dari: firstOfMonth, sampai: today });
  const [summary, setSummary] = useState<ReportSummaryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [printStatement, setPrintStatement] = useState<ReportStatementData | null>(null);
  const [preparingPdf, setPreparingPdf] = useState(false);

  const handleOpenPrintPreview = useCallback(async () => {
    setPreparingPdf(true);
    try {
      const params: Record<string, string> = {};
      if (applied.dari) params.dari = applied.dari;
      if (applied.sampai) params.sampai = applied.sampai;
      const statement = await reportService.getReportStatement(params);
      setPrintStatement(statement);
    } catch (err) {
      if (err instanceof ApiError) showError(err.message);
      else showError("Gagal menyiapkan dokumen PDF laporan keuangan.");
    } finally {
      setPreparingPdf(false);
    }
  }, [applied.dari, applied.sampai, showError]);

  const activePreset = useMemo<PresetKey | null>(() => {
    for (const p of PRESETS) {
      const range = getPresetRange(p.key, now);
      if (range.start === applied.dari && range.end === applied.sampai) return p.key;
    }
    return null;
  }, [applied, now]);

  const isDirty = dari !== applied.dari || sampai !== applied.sampai;

  const headerActions = useMemo(
    () => (
      <button
        type="button"
        onClick={handleOpenPrintPreview}
        disabled={preparingPdf}
        className="no-print inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-800 text-xs sm:text-sm font-medium shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
      >
        <PrinterIcon className="w-4 h-4 text-neutral-600" />
        <span>{preparingPdf ? "Menyiapkan..." : "Cetak / PDF"}</span>
      </button>
    ),
    [handleOpenPrintPreview, preparingPdf]
  );

  useAdminPageHeader(
    "Laporan Keuangan & Export",
    "Ringkasan Laba Rugi, estimasi HPP (BOM), proporsi pembayaran, dan unduhan CSV",
    headerActions
  );

  useEffect(() => {
    let active = true;
    const params: Record<string, string> = {};
    if (applied.dari) params.dari = applied.dari;
    if (applied.sampai) params.sampai = applied.sampai;

    reportService
      .getReportSummary(params)
      .then((res) => {
        if (active) setSummary(res);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiError) showError(err.message);
        else showError("Gagal memuat ringkasan laporan keuangan.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [applied, showError]);

  const applyPreset = (key: PresetKey) => {
    const { start, end } = getPresetRange(key, new Date());
    setDari(start);
    setSampai(end);
    setLoading(true);
    setApplied({ dari: start, sampai: end });
  };

  const handleFilterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setApplied({ dari, sampai });
  };

  const exportParams: Record<string, string> = {};
  if (applied.dari) exportParams.dari = applied.dari;
  if (applied.sampai) exportParams.sampai = applied.sampai;

  const methods: PaymentMethod[] = ["Tunai", "QRIS", "Transfer"];
  const totalTransactions = summary
    ? methods.reduce((acc, m) => acc + summary.paymentBreakdown[m].transaksi, 0)
    : 0;
  const maxExpenseCategory = summary
    ? Math.max(0, ...summary.expenseByCategory.map((c) => c.total))
    : 0;

  const exportLinks = [
    { type: "pnl" as const, label: "Laba Rugi" },
    { type: "sales" as const, label: "Data Penjualan" },
    { type: "expenses" as const, label: "Data Pengeluaran" },
    { type: "stock-logs" as const, label: "Mutasi Stok" },
  ];

  const periodLabel = `${formatDateId(applied.dari)} – ${formatDateId(applied.sampai)}`;

  return (
    <div className="space-y-5">
      {/* Unified Filter & Export Toolbar */}
      <section className="no-print bg-white border border-neutral-200 rounded-xl shadow-[0_1px_2px_rgba(0,0,0,0.03)] overflow-hidden">
        {/* Top Row: Period Presets + Inline Date Range */}
        <div className="p-4 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
          {/* Segmented Preset Control */}
          <div
            role="group"
            aria-label="Preset periode laporan"
            className="inline-flex items-center p-1 rounded-lg bg-neutral-100 border border-neutral-200/70 w-fit max-w-full overflow-x-auto"
          >
            {PRESETS.map((preset) => {
              const isActive = activePreset === preset.key;
              return (
                <button
                  key={preset.key}
                  type="button"
                  onClick={() => applyPreset(preset.key)}
                  aria-pressed={isActive}
                  className={`h-[30px] px-3 rounded-md text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                    isActive
                      ? "bg-white text-neutral-950 shadow-[0_1px_2px_rgba(0,0,0,0.06)] ring-1 ring-neutral-200/80"
                      : "text-neutral-600 hover:text-neutral-950"
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {/* Inline Date Range Form */}
          <form onSubmit={handleFilterSubmit} className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2">
              <label htmlFor="rep-dari" className="sr-only">
                Tanggal mulai
              </label>
              <input
                id="rep-dari"
                type="date"
                value={dari}
                max={sampai || undefined}
                onChange={(e) => setDari(e.target.value)}
                className="h-[38px] rounded-lg border-neutral-300 text-xs sm:text-sm tabular-nums"
              />
              <span className="text-neutral-400 text-xs select-none" aria-hidden="true">
                –
              </span>
              <label htmlFor="rep-sampai" className="sr-only">
                Tanggal akhir
              </label>
              <input
                id="rep-sampai"
                type="date"
                value={sampai}
                min={dari || undefined}
                onChange={(e) => setSampai(e.target.value)}
                className="h-[38px] rounded-lg border-neutral-300 text-xs sm:text-sm tabular-nums"
              />
            </div>
            <button
              type="submit"
              disabled={loading && !isDirty}
              className={`h-[38px] px-4 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                isDirty
                  ? "bg-neutral-950 hover:bg-neutral-800 text-white"
                  : "bg-neutral-900 hover:bg-neutral-800 text-white"
              } disabled:opacity-60 disabled:cursor-not-allowed`}
            >
              {loading && summary ? "Memuat..." : "Terapkan"}
            </button>
          </form>
        </div>

        {/* Bottom Strip: Active Period & Export CSV Actions */}
        <div className="px-4 py-2.5 bg-neutral-50/70 border-t border-neutral-100 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
          <div className="inline-flex items-center gap-1.5 text-xs text-neutral-500">
            <CalendarIcon className="w-3.5 h-3.5 text-neutral-400" />
            <span>Periode aktif:</span>
            <span className="font-medium text-neutral-800 tabular-nums">{periodLabel}</span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium uppercase tracking-wider text-neutral-400 mr-1.5">
              Unduh CSV
            </span>
            {exportLinks.map((item) => (
              <a
                key={item.type}
                href={reportService.getReportExportUrl(item.type, exportParams)}
                className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-neutral-200 bg-white hover:border-neutral-300 hover:bg-neutral-50 text-neutral-700 hover:text-neutral-950 text-xs font-medium shadow-[0_1px_1px_rgba(0,0,0,0.02)] transition-colors"
              >
                <DownloadIcon className="w-3.5 h-3.5 text-neutral-400" />
                <span>{item.label}</span>
              </a>
            ))}
          </div>
        </div>
      </section>

      {loading && !summary ? (
        <div className="bg-white border border-neutral-200 rounded-xl p-12 text-center shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <div className="inline-block w-5 h-5 border-2 border-neutral-300 border-t-neutral-900 rounded-full animate-spin mb-3" />
          <p className="text-sm text-neutral-500">Menghitung ringkasan laporan keuangan...</p>
        </div>
      ) : summary ? (
        <div className={`space-y-5 transition-opacity duration-150 ${loading ? "opacity-60" : "opacity-100"}`}>
          {/* PnL Summary Cards */}
          <section className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3.5">
            {/* Total Omzet */}
            <div className="bg-white border border-neutral-200 rounded-xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] flex flex-col justify-between">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                Total Omzet
              </div>
              <div className="mt-2.5 text-xl font-semibold tracking-tight text-neutral-950 tabular-nums whitespace-nowrap">
                Rp {formatRupiahNumber(summary.totalRevenue)}
              </div>
              <div className="mt-2.5 pt-2.5 border-t border-neutral-100 flex items-center justify-between text-xs text-neutral-500">
                <span>Transaksi selesai</span>
                <span className="font-medium text-neutral-700 tabular-nums">{summary.salesCount} invoice</span>
              </div>
            </div>

            {/* Estimasi HPP */}
            <div className="bg-white border border-neutral-200 rounded-xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] flex flex-col justify-between">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                Estimasi HPP (BOM)
              </div>
              <div className="mt-2.5 text-xl font-semibold tracking-tight text-neutral-950 tabular-nums whitespace-nowrap">
                Rp {formatRupiahNumber(summary.estimatedHpp)}
              </div>
              <div className="mt-2.5 pt-2.5 border-t border-neutral-100 flex items-center justify-between text-xs text-neutral-500">
                <span>Basis perhitungan</span>
                <span className="font-medium text-neutral-700">Modal resep</span>
              </div>
            </div>

            {/* Laba Kotor */}
            <div className="bg-white border border-neutral-200 rounded-xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] flex flex-col justify-between">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                Laba Kotor
              </div>
              <div
                className={`mt-2.5 text-xl font-semibold tracking-tight tabular-nums whitespace-nowrap ${
                  summary.grossProfit < 0 ? "text-red-700" : "text-neutral-950"
                }`}
              >
                {summary.grossProfit < 0 ? "-Rp " : "Rp "}
                {formatRupiahNumber(Math.abs(summary.grossProfit))}
              </div>
              <div className="mt-2.5 pt-2.5 border-t border-neutral-100 flex items-center justify-between text-xs">
                <span className="text-neutral-500">Margin kotor</span>
                <span
                  className={`inline-flex items-center px-1.5 py-0.5 rounded-md text-[11px] font-semibold tabular-nums ${
                    summary.grossMarginPct > 0
                      ? "bg-emerald-50 text-emerald-700"
                      : summary.grossMarginPct < 0
                        ? "bg-red-50 text-red-700"
                        : "bg-neutral-100 text-neutral-600"
                  }`}
                >
                  {summary.grossMarginPct.toLocaleString("id-ID")}%
                </span>
              </div>
            </div>

            {/* Pengeluaran Kas */}
            <div className="bg-white border border-neutral-200 rounded-xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] flex flex-col justify-between">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                Pengeluaran Kas
              </div>
              <div
                className={`mt-2.5 text-xl font-semibold tracking-tight tabular-nums whitespace-nowrap ${
                  summary.totalExpense > 0 ? "text-red-700" : "text-neutral-950"
                }`}
              >
                Rp {formatRupiahNumber(summary.totalExpense)}
              </div>
              <div className="mt-2.5 pt-2.5 border-t border-neutral-100 flex items-center justify-between text-xs text-neutral-500">
                <span>Arus keluar</span>
                <span className="font-medium text-neutral-700 tabular-nums">{summary.expensesCount} catatan</span>
              </div>
            </div>

            {/* Laba Bersih */}
            <div className="bg-neutral-950 border border-neutral-900 text-white rounded-xl p-4 sm:p-5 shadow-[0_1px_3px_rgba(0,0,0,0.12)] flex flex-col justify-between md:col-span-2 xl:col-span-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                  Laba Bersih
                </span>
                <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-white/10 text-neutral-300">
                  Arus Kas
                </span>
              </div>
              <div
                className={`mt-2.5 text-xl font-semibold tracking-tight tabular-nums whitespace-nowrap ${
                  summary.netProfit < 0 ? "text-red-300" : "text-white"
                }`}
              >
                {summary.netProfit < 0 ? "-Rp " : "Rp "}
                {formatRupiahNumber(Math.abs(summary.netProfit))}
              </div>
              <div className="mt-2.5 pt-2.5 border-t border-white/10 flex items-center justify-between text-xs">
                <span className="text-neutral-400">Margin bersih</span>
                <span
                  className={`inline-flex items-center px-1.5 py-0.5 rounded-md text-[11px] font-semibold tabular-nums ${
                    summary.netMarginPct > 0
                      ? "bg-emerald-500/20 text-emerald-300"
                      : summary.netMarginPct < 0
                        ? "bg-red-500/20 text-red-300"
                        : "bg-white/10 text-neutral-300"
                  }`}
                >
                  {summary.netMarginPct.toLocaleString("id-ID")}%
                </span>
              </div>
            </div>
          </section>

          {/* Breakdown Row */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Payment Breakdown */}
            <div className="bg-white border border-neutral-200 rounded-xl shadow-[0_1px_2px_rgba(0,0,0,0.03)] flex flex-col">
              <div className="px-5 py-4 border-b border-neutral-100 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-neutral-950">
                    Pemasukan per Metode Pembayaran
                  </h2>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Distribusi transaksi berdasarkan kanal bayar
                  </p>
                </div>
                <span className="shrink-0 inline-flex items-center px-2 py-1 rounded-md bg-neutral-100 text-[11px] font-medium text-neutral-600 tabular-nums">
                  {totalTransactions} transaksi
                </span>
              </div>

              <div className="p-5 space-y-4 flex-1 flex flex-col justify-center">
                {methods.map((m) => {
                  const row = summary.paymentBreakdown[m];
                  return (
                    <div key={m} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-2 h-2 rounded-full ${PAYMENT_BAR_COLOR[m]}`}
                            aria-hidden="true"
                          />
                          <span className="font-medium text-neutral-900">{m}</span>
                          <span className="text-neutral-400 tabular-nums">{row.transaksi}x</span>
                        </div>
                        <div className="tabular-nums">
                          <span className="font-semibold text-neutral-950">
                            Rp {formatRupiahNumber(row.total)}
                          </span>
                          <span className="ml-1.5 text-neutral-400">
                            {row.persentase.toLocaleString("id-ID")}%
                          </span>
                        </div>
                      </div>
                      <div className="h-2 rounded-full bg-neutral-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${PAYMENT_BAR_COLOR[m]}`}
                          style={{ width: `${Math.min(100, row.persentase)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Expense by Category */}
            <div className="bg-white border border-neutral-200 rounded-xl shadow-[0_1px_2px_rgba(0,0,0,0.03)] flex flex-col">
              <div className="px-5 py-4 border-b border-neutral-100 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-neutral-950">
                    Pengeluaran per Kategori
                  </h2>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Rincian arus kas keluar selama periode aktif
                  </p>
                </div>
                <span className="shrink-0 inline-flex items-center px-2 py-1 rounded-md bg-neutral-100 text-[11px] font-medium text-neutral-600 tabular-nums">
                  {summary.expenseByCategory.length} kategori
                </span>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-center">
                {summary.expenseByCategory.length === 0 ? (
                  <div className="py-5 flex flex-col items-center justify-center text-center">
                    <div className="w-10 h-10 rounded-full bg-neutral-100 flex items-center justify-center text-neutral-400 mb-2.5">
                      <EmptyChartIcon className="w-5 h-5" />
                    </div>
                    <p className="text-sm font-medium text-neutral-700">
                      Belum ada pengeluaran
                    </p>
                    <p className="text-xs text-neutral-500 mt-0.5 max-w-[260px]">
                      Catatan kas keluar pada periode {periodLabel} akan muncul di sini.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {summary.expenseByCategory.map((cat) => {
                      const pct =
                        summary.totalExpense > 0
                          ? (cat.total / summary.totalExpense) * 100
                          : maxExpenseCategory > 0
                            ? (cat.total / maxExpenseCategory) * 100
                            : 0;
                      return (
                        <div key={cat.kategori} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className="w-2 h-2 rounded-full bg-red-500 shrink-0"
                                aria-hidden="true"
                              />
                              <span className="font-medium text-neutral-900 truncate">
                                {cat.kategori}
                              </span>
                              <span className="text-neutral-400 tabular-nums shrink-0">
                                {cat.count} catatan
                              </span>
                            </div>
                            <span className="font-semibold text-red-700 tabular-nums shrink-0 ml-2">
                              Rp {formatRupiahNumber(cat.total)}
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-neutral-100 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-red-500/80 transition-all duration-300"
                              style={{ width: `${Math.min(100, pct)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Product Performance Table */}
          <section className="bg-white border border-neutral-200 rounded-xl shadow-[0_1px_2px_rgba(0,0,0,0.03)] overflow-hidden">
            <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between gap-3">
              <div>
                <h2 id="report-products-heading" className="text-sm font-semibold text-neutral-950">
                  Performa Menu &amp; Kontribusi Margin
                </h2>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Hingga 8 produk dengan kontribusi omzet terbesar pada periode terpilih
                </p>
              </div>
              <span className="shrink-0 inline-flex items-center px-2 py-1 rounded-md bg-neutral-100 text-[11px] font-medium text-neutral-600 tabular-nums">
                {summary.topProducts.length} produk
              </span>
            </div>

            <TableWrapper labelledBy="report-products-heading">
              <table className="data-table responsive-stack text-sm">
                <thead className="bg-neutral-50/90 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                  <tr>
                    <th scope="col" className="px-5 py-3 text-left border-b border-neutral-200">
                      Produk
                    </th>
                    <th scope="col" className="px-4 py-3 text-left border-b border-neutral-200">
                      Kategori
                    </th>
                    <th scope="col" className="px-4 py-3 text-right border-b border-neutral-200">
                      Qty
                    </th>
                    <th scope="col" className="px-4 py-3 text-right border-b border-neutral-200">
                      Omzet
                    </th>
                    <th scope="col" className="px-4 py-3 text-right border-b border-neutral-200">
                      Est. HPP
                    </th>
                    <th scope="col" className="px-5 py-3 text-right border-b border-neutral-200">
                      Laba Kotor
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {summary.topProducts.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-10 text-center">
                        <p className="text-sm font-medium text-neutral-700">
                          Belum ada data penjualan produk
                        </p>
                        <p className="text-xs text-neutral-500 mt-0.5">
                          Coba ubah rentang tanggal ke periode lain untuk melihat kontribusi menu.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    summary.topProducts.map((p, idx) => {
                      const marginPct = p.omzet > 0 ? Math.round((p.labaKotor / p.omzet) * 100) : 0;
                      return (
                        <tr key={idx} className="hover:bg-neutral-50/70 transition-colors">
                          <th scope="row" className="px-5 py-3.5 font-medium text-neutral-950">
                            {p.nama_produk}
                          </th>
                          <td data-label="Kategori" className="px-4 py-3.5">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-neutral-100 text-neutral-600 text-xs font-medium">
                              {p.kategori}
                            </span>
                          </td>
                          <td data-label="Qty" className="px-4 py-3.5 text-right tabular-nums text-neutral-900">
                            {formatRupiahNumber(p.qty)}
                          </td>
                          <td data-label="Omzet" className="px-4 py-3.5 text-right tabular-nums font-medium text-neutral-950">
                            Rp {formatRupiahNumber(p.omzet)}
                          </td>
                          <td data-label="Est. HPP" className="px-4 py-3.5 text-right tabular-nums text-neutral-600">
                            Rp {formatRupiahNumber(p.hpp)}
                          </td>
                          <td
                            data-label="Laba Kotor"
                            className={`px-5 py-3.5 text-right tabular-nums font-semibold ${
                              p.labaKotor < 0 ? "text-red-700" : "text-emerald-700"
                            }`}
                          >
                            <div>Rp {formatRupiahNumber(p.labaKotor)}</div>
                            <div className="text-[11px] font-normal text-neutral-400">
                              Margin {marginPct}%
                            </div>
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
      ) : null}

      <FinancialReportPrintModal
        statement={printStatement}
        onClose={() => setPrintStatement(null)}
      />
    </div>
  );
}
