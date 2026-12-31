"use client";

import Link from "next/link";
import type { DashboardData, PaymentMethod } from "@/types/order";
import { formatRupiahNumber } from "@/components/ui/Table";

interface DashboardBusinessInsightsProps {
  currentMonthLabel: string;
  paymentBreakdown: DashboardData["paymentBreakdown"];
  topProducts: DashboardData["topProducts"];
}

const PAYMENT_STYLES: Record<PaymentMethod, { bar: string; badge: string }> = {
  Tunai: { bar: "bg-neutral-900", badge: "bg-neutral-100 text-neutral-800 border-neutral-200" },
  QRIS: { bar: "bg-emerald-600", badge: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  Transfer: { bar: "bg-amber-500", badge: "bg-amber-50 text-amber-800 border-amber-200" },
};

export default function DashboardBusinessInsights({
  currentMonthLabel,
  paymentBreakdown,
  topProducts,
}: DashboardBusinessInsightsProps) {
  const methods: PaymentMethod[] = ["Tunai", "QRIS", "Transfer"];
  const totalPaymentTx = methods.reduce(
    (sum, m) => sum + (paymentBreakdown[m]?.transaksi ?? 0),
    0
  );

  return (
    <section className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      {/* Payment Method Breakdown */}
      <div className="xl:col-span-5 bg-white border border-neutral-200 rounded-xl p-5 sm:p-6 flex flex-col">
        <div className="flex items-start justify-between gap-3 mb-5">
          <div>
            <h2 className="text-sm font-semibold text-neutral-950">
              Proporsi Metode Pembayaran
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Periode {currentMonthLabel} &middot; {totalPaymentTx} transaksi
            </p>
          </div>
          <Link
            href="/reports"
            className="text-xs font-medium text-neutral-700 hover:text-neutral-950 underline-offset-4 hover:underline"
          >
            Laporan &rarr;
          </Link>
        </div>

        <div className="space-y-4 flex-1">
          {methods.map((method) => {
            const row = paymentBreakdown[method] ?? {
              total: 0,
              transaksi: 0,
              persentase: 0,
            };
            const styles = PAYMENT_STYLES[method];
            return (
              <div key={method} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex px-2 py-0.5 rounded-md font-semibold border ${styles.badge}`}
                    >
                      {method}
                    </span>
                    <span className="text-neutral-500 tabular-nums">
                      {row.transaksi} transaksi
                    </span>
                  </div>
                  <div className="text-right tabular-nums">
                    <span className="font-semibold text-neutral-950">
                      Rp {formatRupiahNumber(row.total)}
                    </span>
                    <span className="ml-1.5 text-neutral-500">
                      ({row.persentase.toLocaleString("id-ID", { maximumFractionDigits: 1 })}%)
                    </span>
                  </div>
                </div>
                <div className="h-2 w-full rounded-full bg-neutral-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${styles.bar}`}
                    style={{ width: `${Math.min(100, Math.max(0, row.persentase))}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Top Selling Products */}
      <div className="xl:col-span-7 bg-white border border-neutral-200 rounded-xl p-5 sm:p-6 flex flex-col">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <h2 className="text-sm font-semibold text-neutral-950">
              Menu Terlaris Bulan Ini
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Berdasarkan jumlah porsi/item terjual untuk acuan produksi dapur
            </p>
          </div>
          <Link
            href="/products"
            className="text-xs font-medium text-neutral-700 hover:text-neutral-950 underline-offset-4 hover:underline"
          >
            Kelola Menu &rarr;
          </Link>
        </div>

        {topProducts.length === 0 ? (
          <div className="flex-1 flex items-center justify-center rounded-lg border border-dashed border-neutral-200 bg-neutral-50/70 py-10 text-center text-xs text-neutral-500">
            Belum ada data penjualan menu pada bulan ini.
          </div>
        ) : (
          <div className="divide-y divide-neutral-100 flex-1">
            {topProducts.map((prod, idx) => (
              <div
                key={`${prod.nama_produk}-${idx}`}
                className="py-3 flex items-center justify-between gap-4 first:pt-1 last:pb-1"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold tabular-nums shrink-0 ${
                      idx === 0
                        ? "bg-neutral-900 text-white"
                        : "bg-neutral-100 text-neutral-600 border border-neutral-200"
                    }`}
                  >
                    #{idx + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-neutral-950 truncate">
                      {prod.nama_produk}
                    </div>
                    <div className="text-xs text-neutral-500">{prod.kategori}</div>
                  </div>
                </div>
                <div className="text-right shrink-0 tabular-nums">
                  <div className="text-sm font-semibold text-neutral-950">
                    {formatRupiahNumber(prod.total_qty)} terjual
                  </div>
                  <div className="text-xs text-neutral-500">
                    Rp {formatRupiahNumber(prod.total_omzet)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
