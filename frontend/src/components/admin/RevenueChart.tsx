"use client";

import { useEffect, useRef, useState } from "react";
import Chart from "chart.js/auto";
import type { DashboardData } from "@/types/order";
import { formatRupiahNumber } from "@/components/ui/Table";

interface RevenueChartProps {
  currentYear: number;
  chartData: DashboardData["chartData"];
  insights: DashboardData["insights"];
}

type TrendTabKey = "mingguan" | "bulanan" | "tahunan";

const rupiah = (value: number) => `Rp ${Number(value || 0).toLocaleString("id-ID")}`;

const compactRupiah = (value: number | string) => {
  const num = Number(value || 0);
  if (num >= 1_000_000_000) return `Rp ${(num / 1_000_000_000).toFixed(1).replace(".0", "")}M`;
  if (num >= 1_000_000) return `Rp ${(num / 1_000_000).toFixed(1).replace(".0", "")}jt`;
  if (num >= 1_000) return `Rp ${Math.round(num / 1_000)}rb`;
  return `Rp ${num}`;
};

const commonFont = { family: "Inter, system-ui, sans-serif", size: 11 };

function getChartPalette() {
  return {
    primary: "#18181b",
    primaryFill: "rgba(24, 24, 27, 0.07)",
    secondary: "#e2e8f0",
    secondaryBorder: "#94a3b8",
    mutedBar: "#e4e4e7",
    grid: "#f1f5f9",
    ticks: "#64748b",
    tooltipBg: "#18181b",
    tooltipBorder: "#27272a",
    tooltipTitle: "#ffffff",
    tooltipBody: "#e4e4e7",
  };
}

export default function RevenueChart({
  currentYear,
  chartData,
  insights,
}: RevenueChartProps) {
  const [activeTab, setActiveTab] = useState<TrendTabKey>("mingguan");

  const ieCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const weeklyCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const monthlyCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const yearlyCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // 1. Pemasukan vs Pengeluaran Bar Chart
  useEffect(() => {
    const canvas = ieCanvasRef.current;
    if (!canvas) return;
    const palette = getChartPalette();

    const instance = new Chart(canvas, {
      type: "bar",
      data: {
        labels: chartData.monthLabels,
        datasets: [
          {
            label: "Pemasukan",
            data: chartData.incomeMonthly,
            backgroundColor: palette.primary,
            borderRadius: 4,
            maxBarThickness: 16,
          },
          {
            label: "Pengeluaran",
            data: chartData.expenseMonthly,
            backgroundColor: palette.secondary,
            borderColor: palette.secondaryBorder,
            borderWidth: 1,
            borderRadius: 4,
            maxBarThickness: 16,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: palette.tooltipBg,
            borderColor: palette.tooltipBorder,
            borderWidth: 1,
            titleColor: palette.tooltipTitle,
            bodyColor: palette.tooltipBody,
            padding: 10,
            cornerRadius: 6,
            callbacks: {
              label: (ctx) => `${ctx.dataset.label}: ${rupiah(ctx.parsed.y ?? 0)}`,
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: palette.ticks, font: commonFont },
          },
          y: {
            beginAtZero: true,
            grid: { color: palette.grid },
            border: { display: false },
            ticks: {
              color: palette.ticks,
              font: commonFont,
              callback: (val) => compactRupiah(val),
            },
          },
        },
      },
    });

    return () => {
      instance.destroy();
    };
  }, [chartData]);

  // 2. Active Trend Chart (Mingguan / Bulanan / Tahunan) via Chart.js
  useEffect(() => {
    let instance: Chart | null = null;

    if (activeTab === "mingguan" && weeklyCanvasRef.current) {
      const palette = getChartPalette();
      const weeklyMax = Math.max(...chartData.weekly.totals, 0);
      const weeklyColors = chartData.weekly.totals.map((v) =>
        v === weeklyMax && v > 0 ? palette.primary : palette.mutedBar
      );

      instance = new Chart(weeklyCanvasRef.current, {
        type: "bar",
        data: {
          labels: chartData.weekly.labels,
          datasets: [
            {
              label: "Total Penjualan",
              data: chartData.weekly.totals,
              backgroundColor: weeklyColors,
              borderRadius: 5,
              maxBarThickness: 36,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: palette.tooltipBg,
              borderColor: palette.tooltipBorder,
              borderWidth: 1,
              titleColor: palette.tooltipTitle,
              bodyColor: palette.tooltipBody,
              padding: 10,
              cornerRadius: 6,
              callbacks: {
                label: (c) => `Omzet: ${rupiah(c.parsed.y ?? 0)}`,
                afterLabel: (c) => `Transaksi: ${chartData.weekly.counts[c.dataIndex]}x`,
              },
            },
          },
          scales: {
            x: { grid: { display: false }, ticks: { color: palette.ticks, font: commonFont } },
            y: {
              beginAtZero: true,
              grid: { color: palette.grid },
              border: { display: false },
              ticks: { color: palette.ticks, font: commonFont, callback: (v) => compactRupiah(v) },
            },
          },
        },
      });
    } else if (activeTab === "bulanan" && monthlyCanvasRef.current) {
      const palette = getChartPalette();
      instance = new Chart(monthlyCanvasRef.current, {
        type: "line",
        data: {
          labels: chartData.monthly.labels,
          datasets: [
            {
              label: "Omzet Bulanan",
              data: chartData.monthly.totals,
              borderColor: palette.primary,
              backgroundColor: palette.primaryFill,
              borderWidth: 2,
              fill: true,
              tension: 0.3,
              pointRadius: 3.5,
              pointHoverRadius: 5,
              pointBackgroundColor: palette.primary,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: palette.tooltipBg,
              borderColor: palette.tooltipBorder,
              borderWidth: 1,
              titleColor: palette.tooltipTitle,
              bodyColor: palette.tooltipBody,
              padding: 10,
              cornerRadius: 6,
              callbacks: {
                label: (c) => `Omzet: ${rupiah(c.parsed.y ?? 0)}`,
                afterLabel: (c) => `Transaksi: ${chartData.monthly.counts[c.dataIndex]}x`,
              },
            },
          },
          scales: {
            x: { grid: { display: false }, ticks: { color: palette.ticks, font: commonFont } },
            y: {
              beginAtZero: true,
              grid: { color: palette.grid },
              border: { display: false },
              ticks: { color: palette.ticks, font: commonFont, callback: (v) => compactRupiah(v) },
            },
          },
        },
      });
    } else if (activeTab === "tahunan" && yearlyCanvasRef.current) {
      const palette = getChartPalette();
      const yearlyMax = Math.max(...chartData.yearly.totals, 0);
      instance = new Chart(yearlyCanvasRef.current, {
        type: "bar",
        data: {
          labels: chartData.yearly.labels,
          datasets: [
            {
              label: "Omzet Tahunan",
              data: chartData.yearly.totals,
              backgroundColor: chartData.yearly.totals.map((v) =>
                v === yearlyMax && v > 0 ? palette.primary : palette.secondaryBorder
              ),
              borderRadius: 5,
              maxBarThickness: 56,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: palette.tooltipBg,
              borderColor: palette.tooltipBorder,
              borderWidth: 1,
              titleColor: palette.tooltipTitle,
              bodyColor: palette.tooltipBody,
              padding: 10,
              cornerRadius: 6,
              callbacks: {
                label: (c) => `Omzet: ${rupiah(c.parsed.y ?? 0)}`,
                afterLabel: (c) => `Transaksi: ${chartData.yearly.counts[c.dataIndex]}x`,
              },
            },
          },
          scales: {
            x: { grid: { display: false }, ticks: { color: palette.ticks, font: commonFont } },
            y: {
              beginAtZero: true,
              grid: { color: palette.grid },
              border: { display: false },
              ticks: { color: palette.ticks, font: commonFont, callback: (v) => compactRupiah(v) },
            },
          },
        },
      });
    }

    return () => {
      instance?.destroy();
    };
  }, [activeTab, chartData]);

  return (
    <section className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      {/* Income vs Expense Bar Chart */}
      <div className="xl:col-span-6 bg-white border border-neutral-200 rounded-xl p-5 sm:p-6 flex flex-col">
        <div className="flex flex-wrap items-start justify-between gap-2 mb-5">
          <div>
            <h2 className="text-sm font-semibold text-neutral-950">
              Pemasukan vs Pengeluaran ({currentYear})
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Perbandingan arus kas bulanan Januari–Desember
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-neutral-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-neutral-900" />
              Pemasukan
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-neutral-300 border border-neutral-400" />
              Pengeluaran
            </span>
          </div>
        </div>
        <div className="relative flex-1 min-h-[300px]">
          <canvas ref={ieCanvasRef} aria-label="Grafik Pemasukan vs Pengeluaran Bulanan" />
        </div>
      </div>

      {/* Interactive Sales Trend Tabs + Pattern Summary */}
      <div className="xl:col-span-6 bg-white border border-neutral-200 rounded-xl p-5 sm:p-6 flex flex-col">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div>
            <h2 className="text-sm font-semibold text-neutral-950">
              Tren Penjualan &amp; Pola Permintaan
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Pantau periode puncak penjualan untuk menyiapkan stok tusukan
            </p>
          </div>

          {/* Monochrome Segmented Control */}
          <div
            id="sales-trend-tablist"
            role="tablist"
            aria-label="Periode Tren Penjualan"
            className="inline-flex items-center bg-neutral-100 border border-neutral-200 p-1 rounded-lg"
          >
            {(
              [
                { key: "mingguan", label: "Mingguan" },
                { key: "bulanan", label: "Bulanan" },
                { key: "tahunan", label: "Tahunan" },
              ] as const
            ).map((t) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                id={`tab-${t.key}`}
                aria-selected={activeTab === t.key}
                onClick={() => setActiveTab(t.key)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  activeTab === t.key
                    ? "bg-white text-neutral-950 shadow-2xs"
                    : "text-neutral-500 hover:text-neutral-900"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="analytics-panels flex-1">
          {activeTab === "mingguan" && (
            <div role="tabpanel" id="panel-mingguan" aria-labelledby="tab-mingguan" tabIndex={0}>
              <div className="pt-2 space-y-4">
                <div className="relative h-[220px]">
                  <canvas
                    ref={weeklyCanvasRef}
                    aria-label="Grafik Penjualan Mingguan Senin sampai Minggu"
                  />
                </div>
                <div className="rounded-lg bg-neutral-50 border border-neutral-200 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-semibold uppercase tracking-wider text-neutral-900">
                      Ringkasan Mingguan
                    </span>
                    <span className="text-xs font-semibold text-neutral-950 tabular-nums">
                      Puncak: {insights.mingguan.periode} (Rp{" "}
                      {formatRupiahNumber(insights.mingguan.total)})
                    </span>
                  </div>
                  <p className="text-xs text-neutral-600 leading-relaxed">
                    {insights.mingguan.rekomendasi}
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === "bulanan" && (
            <div role="tabpanel" id="panel-bulanan" aria-labelledby="tab-bulanan" tabIndex={0}>
              <div className="pt-2 space-y-4">
                <div className="relative h-[220px]">
                  <canvas
                    ref={monthlyCanvasRef}
                    aria-label="Grafik Penjualan Bulanan Januari sampai Desember"
                  />
                </div>
                <div className="rounded-lg bg-neutral-50 border border-neutral-200 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-semibold uppercase tracking-wider text-neutral-900">
                      Ringkasan Bulanan
                    </span>
                    <span className="text-xs font-semibold text-neutral-950 tabular-nums">
                      Puncak: {insights.bulanan.periode} (Rp{" "}
                      {formatRupiahNumber(insights.bulanan.total)})
                    </span>
                  </div>
                  <p className="text-xs text-neutral-600 leading-relaxed">
                    {insights.bulanan.rekomendasi}
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === "tahunan" && (
            <div role="tabpanel" id="panel-tahunan" aria-labelledby="tab-tahunan" tabIndex={0}>
              <div className="pt-2 space-y-4">
                <div className="relative h-[220px]">
                  <canvas ref={yearlyCanvasRef} aria-label="Grafik Perbandingan Penjualan Tahunan" />
                </div>
                <div className="rounded-lg bg-neutral-50 border border-neutral-200 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-semibold uppercase tracking-wider text-neutral-900">
                      Ringkasan Tahunan
                    </span>
                    <span className="text-xs font-semibold text-neutral-950 tabular-nums">
                      Tertinggi: {insights.tahunan.periode} (Rp{" "}
                      {formatRupiahNumber(insights.tahunan.total)})
                    </span>
                  </div>
                  <p className="text-xs text-neutral-600 leading-relaxed">
                    {insights.tahunan.rekomendasi}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
