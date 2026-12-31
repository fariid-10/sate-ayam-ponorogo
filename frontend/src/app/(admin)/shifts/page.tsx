"use client";

import { useEffect, useState } from "react";
import { reportService } from "@/services/reportService";
import { ApiError } from "@/services/apiClient";
import type { CashierShift } from "@/types/order";
import { TableWrapper, formatDateTime, formatRupiahNumber } from "@/components/ui/Table";
import { useAdminPageHeader, useAdminShell } from "@/components/admin/AdminShellContext";

export default function AdminShiftsPage() {
  const { showError } = useAdminShell();
  const [dari, setDari] = useState("");
  const [sampai, setSampai] = useState("");
  const [applied, setApplied] = useState({ dari: "", sampai: "" });
  const [activeShift, setActiveShift] = useState<CashierShift | null>(null);
  const [history, setHistory] = useState<CashierShift[]>([]);
  const [loading, setLoading] = useState(true);

  useAdminPageHeader(
    "Rekap Shift Kasir & Rekonsiliasi Kas",
    "Pantau shift kasir berjalan, modal awal, penjualan tunai/non-tunai, serta selisih kas fisik"
  );

  useEffect(() => {
    let active = true;
    const params: Record<string, string> = {};
    if (applied.dari) params.dari = applied.dari;
    if (applied.sampai) params.sampai = applied.sampai;

    reportService
      .getShiftsHistory(params)
      .then((res) => {
        if (!active) return;
        setActiveShift(res.activeShift);
        setHistory(res.history);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiError) showError(err.message);
        else showError("Gagal memuat riwayat shift kasir.");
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
    setApplied({ dari, sampai });
  };

  const handleReset = () => {
    setDari("");
    setSampai("");
    setLoading(true);
    setApplied({ dari: "", sampai: "" });
  };

  return (
    <div className="space-y-6">
      {/* Active Shift Banner */}
      <section className="bg-white border border-neutral-200 rounded-xl p-5">
        {activeShift ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                  Shift Aktif
                </span>
                <span className="text-sm font-semibold text-neutral-950">
                  {activeShift.userKodeAkun || activeShift.user?.kodeAkun
                    ? `${activeShift.userKodeAkun || activeShift.user?.kodeAkun} · `
                    : ""}
                  {activeShift.user?.name || "Kasir"}
                </span>
                <span className="text-xs text-neutral-500 tabular-nums">
                  dibuka {formatDateTime(activeShift.waktuBuka)}
                </span>
              </div>
              <span className="text-xs text-neutral-500 tabular-nums">
                {activeShift.txCount ?? 0} transaksi tercatat
              </span>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 pt-2 border-t border-neutral-100">
              <div>
                <div className="text-xs text-neutral-500">Modal Awal</div>
                <div className="mt-1 text-lg font-semibold text-neutral-950 tabular-nums">
                  Rp {formatRupiahNumber(activeShift.modalAwal)}
                </div>
              </div>
              <div>
                <div className="text-xs text-neutral-500">Penjualan Tunai</div>
                <div className="mt-1 text-lg font-semibold text-neutral-950 tabular-nums">
                  Rp {formatRupiahNumber(activeShift.cashSales ?? 0)}
                </div>
              </div>
              <div>
                <div className="text-xs text-neutral-500">Non-Tunai (QRIS/Transfer)</div>
                <div className="mt-1 text-lg font-semibold text-neutral-950 tabular-nums">
                  Rp {formatRupiahNumber(activeShift.nonCashSales ?? 0)}
                </div>
              </div>
              <div>
                <div className="text-xs text-neutral-500">Kas Keluar</div>
                <div className="mt-1 text-lg font-semibold text-amber-700 tabular-nums">
                  Rp {formatRupiahNumber(activeShift.pettyCashTotal ?? 0)}
                </div>
              </div>
              <div>
                <div className="text-xs text-neutral-500">Kas Seharusnya</div>
                <div className="mt-1 text-lg font-semibold text-emerald-700 tabular-nums">
                  Rp {formatRupiahNumber(activeShift.expectedCash ?? activeShift.modalAwal)}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-neutral-600">
            <div>
              <span className="font-semibold text-neutral-900">Tidak ada shift kasir aktif.</span>{" "}
              <span className="text-xs text-neutral-500">
                Kasir dapat membuka shift baru dari menu Terminal POS (/shift).
              </span>
            </div>
          </div>
        )}
      </section>

      {/* Date Filter */}
      <section className="bg-white border border-neutral-200 rounded-xl p-4">
        <form onSubmit={handleFilter} className="flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="sh-dari" className="block text-xs font-medium text-neutral-600 mb-1">
              Dari Tanggal
            </label>
            <input
              id="sh-dari"
              type="date"
              value={dari}
              onChange={(e) => setDari(e.target.value)}
              className="rounded-lg border-neutral-300 text-sm tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="sh-sampai" className="block text-xs font-medium text-neutral-600 mb-1">
              Sampai Tanggal
            </label>
            <input
              id="sh-sampai"
              type="date"
              value={sampai}
              onChange={(e) => setSampai(e.target.value)}
              className="rounded-lg border-neutral-300 text-sm tabular-nums"
            />
          </div>
          <button
            type="submit"
            className="px-3.5 py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-white text-sm font-medium"
          >
            Filter
          </button>
          {(applied.dari || applied.sampai) && (
            <button
              type="button"
              onClick={handleReset}
              className="px-3.5 py-2 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-700 text-sm font-medium"
            >
              Reset
            </button>
          )}
        </form>
      </section>

      {/* History Table */}
      <section className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between">
          <h2 id="shifts-table-heading" className="text-sm font-semibold text-neutral-950">
            Riwayat Shift &amp; Selisih Kas
          </h2>
          <span className="text-xs text-neutral-500 tabular-nums">{history.length} shift</span>
        </div>

        <TableWrapper labelledBy="shifts-table-heading">
          <table className="data-table responsive-stack text-sm">
            <thead className="bg-neutral-50 text-xs font-semibold uppercase tracking-wider text-neutral-500">
              <tr>
                <th scope="col" className="px-5 py-3 text-left border-b border-neutral-200">
                  Kasir &amp; Waktu
                </th>
                <th scope="col" className="px-4 py-3 text-right border-b border-neutral-200">
                  Modal Awal
                </th>
                <th scope="col" className="px-4 py-3 text-right border-b border-neutral-200">
                  Tunai
                </th>
                <th scope="col" className="px-4 py-3 text-right border-b border-neutral-200">
                  Non-Tunai
                </th>
                <th scope="col" className="px-4 py-3 text-right border-b border-neutral-200">
                  Kas Keluar
                </th>
                <th scope="col" className="px-4 py-3 text-right border-b border-neutral-200">
                  Kas Seharusnya
                </th>
                <th scope="col" className="px-4 py-3 text-right border-b border-neutral-200">
                  Setoran Fisik
                </th>
                <th scope="col" className="px-5 py-3 text-right border-b border-neutral-200">
                  Selisih
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-neutral-500">
                    Memuat riwayat shift kasir...
                  </td>
                </tr>
              ) : history.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-12 text-center text-neutral-500">
                    Belum ada riwayat shift kasir tercatat.
                  </td>
                </tr>
              ) : (
                history.map((s) => {
                  const disc = s.discrepancy ?? s.variance ?? null;
                  const openerCode = s.userKodeAkun || s.user?.kodeAkun;
                  const closerCode = s.closedByKodeAkun || s.closedBy?.kodeAkun;
                  return (
                    <tr key={s.id} className="hover:bg-neutral-50/70">
                      <th scope="row" className="px-5 py-3.5">
                        <div className="font-medium text-neutral-950">
                          {openerCode ? `${openerCode} · ` : ""}
                          {s.user?.name || "Kasir"}
                        </div>
                        <div className="text-[11px] text-neutral-500 tabular-nums">
                          {formatDateTime(s.waktuBuka)}
                          {s.waktuTutup ? ` – ${formatDateTime(s.waktuTutup)}` : " (Aktif)"}
                        </div>
                        {s.waktuTutup && (closerCode || s.closedBy?.name) && (
                          <div className="text-[11px] text-neutral-500 mt-0.5">
                            Ditutup: {closerCode ? `${closerCode} · ` : ""}
                            {s.closedBy?.name || s.user?.name || "—"}
                            {s.kasAkhirFisik !== null
                              ? ` · Setor Rp ${formatRupiahNumber(s.kasAkhirFisik)}`
                              : ""}
                          </div>
                        )}
                        {s.catatanShift && (
                          <div className="text-[11px] text-neutral-400 mt-0.5">
                            {s.catatanShift}
                          </div>
                        )}
                      </th>
                      <td data-label="Modal Awal" className="px-4 py-3.5 text-right tabular-nums text-neutral-700">
                        Rp {formatRupiahNumber(s.modalAwal)}
                      </td>
                      <td data-label="Tunai" className="px-4 py-3.5 text-right tabular-nums text-neutral-900">
                        Rp {formatRupiahNumber(s.cashSales ?? 0)}
                      </td>
                      <td data-label="Non-Tunai" className="px-4 py-3.5 text-right tabular-nums text-neutral-600">
                        Rp {formatRupiahNumber(s.nonCashSales ?? 0)}
                      </td>
                      <td data-label="Kas Keluar" className="px-4 py-3.5 text-right tabular-nums text-amber-700">
                        Rp {formatRupiahNumber(s.pettyCashTotal ?? 0)}
                      </td>
                      <td data-label="Kas Seharusnya" className="px-4 py-3.5 text-right tabular-nums font-medium text-neutral-950">
                        Rp {formatRupiahNumber(s.expectedCash ?? s.modalAwal)}
                      </td>
                      <td data-label="Setoran Fisik" className="px-4 py-3.5 text-right tabular-nums text-neutral-900">
                        {s.kasAkhirFisik !== null
                          ? `Rp ${formatRupiahNumber(s.kasAkhirFisik)}`
                          : "-"}
                      </td>
                      <td data-label="Selisih" className="px-5 py-3.5 text-right">
                        {disc === null ? (
                          <span className="inline-flex px-2 py-0.5 rounded-full text-[11px] font-medium bg-neutral-100 text-neutral-600 border border-neutral-200">
                            Berjalan
                          </span>
                        ) : disc === 0 ? (
                          <span className="inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Pas
                          </span>
                        ) : disc > 0 ? (
                          <span className="inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-neutral-900 text-white tabular-nums">
                            Lebih +Rp {formatRupiahNumber(disc)}
                          </span>
                        ) : (
                          <span className="inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-red-50 text-red-700 border border-red-200 tabular-nums">
                            Kurang -Rp {formatRupiahNumber(Math.abs(disc))}
                          </span>
                        )}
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
