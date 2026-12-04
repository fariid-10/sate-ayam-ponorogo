"use client";

import { useCallback, useEffect, useState } from "react";
import { orderService } from "@/services/orderService";
import { ApiError } from "@/services/apiClient";
import type { CashierShift } from "@/types/order";
import { formatDateTime, formatRupiahNumber } from "@/components/ui/Table";

export default function PosShiftPage() {
  const [activeShift, setActiveShift] = useState<CashierShift | null>(null);
  const [history, setHistory] = useState<CashierShift[]>([]);
  const [recap, setRecap] = useState({
    cashToday: 0,
    nonCashToday: 0,
    totalTransactions: 0,
  });
  const [modalAwal, setModalAwal] = useState("200000");
  const [kasAkhir, setKasAkhir] = useState("");
  const [catatan, setCatatan] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  const loadShift = useCallback(() => {
    orderService
      .getCurrentShift()
      .then((res) => {
        setActiveShift(res.activeShift);
        setHistory(res.history);
        setRecap(res.recap);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadShift();
  }, [loadShift]);

  const handleOpenShift = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await orderService.openShift(Number(modalAwal), catatan || undefined);
      setMessage(res.message);
      setCatatan("");
      loadShift();
    } catch (err) {
      if (err instanceof ApiError) setMessage(err.message);
    }
  };

  const handleCloseShift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeShift) return;
    try {
      const res = await orderService.closeShift(
        activeShift.id,
        Number(kasAkhir),
        catatan || undefined
      );
      setMessage(res.message);
      setKasAkhir("");
      setCatatan("");
      loadShift();
    } catch (err) {
      if (err instanceof ApiError) setMessage(err.message);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {message && (
        <div className="p-4 rounded-xl bg-neutral-100 border border-neutral-300 text-neutral-900 text-sm font-medium">
          {message}
        </div>
      )}

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium uppercase text-slate-500">Kas Tunai Hari Ini</div>
          <div className="mt-2 text-2xl font-bold text-emerald-600 tabular-nums">
            Rp {formatRupiahNumber(recap.cashToday)}
          </div>
        </div>
        <div className="bg-white border border-neutral-200 rounded-xl p-4">
          <div className="text-xs font-medium uppercase text-neutral-500">
            QRIS &amp; Transfer Hari Ini
          </div>
          <div className="mt-2 text-2xl font-bold text-neutral-950 tabular-nums">
            Rp {formatRupiahNumber(recap.nonCashToday)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium uppercase text-slate-500">Transaksi Hari Ini</div>
          <div className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {recap.totalTransactions} invoice
          </div>
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xs">
        {!activeShift ? (
          <form onSubmit={handleOpenShift} className="space-y-4 max-w-md">
            <h2 className="text-base font-bold text-slate-900">Buka Shift Kasir Baru</h2>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Modal Kas Awal di Laci (Rp)
              </label>
              <input
                type="number"
                min="0"
                required
                value={modalAwal}
                onChange={(e) => setModalAwal(e.target.value)}
                className="block w-full rounded-lg border-slate-300 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Catatan Pembukaan Shift
              </label>
              <input
                type="text"
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                placeholder="Contoh: Shift Sore Lapak Pacet"
                className="block w-full rounded-lg border-slate-300 text-sm"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold"
            >
              Buka Shift Kasir
            </button>
          </form>
        ) : (
          <form onSubmit={handleCloseShift} className="space-y-4 max-w-md">
            <div className="inline-flex px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
              Shift Aktif sejak {formatDateTime(activeShift.waktuBuka)}
            </div>
            <h2 className="text-base font-bold text-slate-900">Tutup Shift &amp; Setor Kas</h2>
            <p className="text-xs text-slate-500">
              Modal awal tercatat: <strong>Rp {formatRupiahNumber(activeShift.modalAwal)}</strong>
            </p>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Total Uang Fisik Aktual di Laci (Rp)
              </label>
              <input
                type="number"
                min="0"
                required
                value={kasAkhir}
                onChange={(e) => setKasAkhir(e.target.value)}
                placeholder="Hitung uang tunai di laci..."
                className="block w-full rounded-lg border-slate-300 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Catatan Penutupan Shift
              </label>
              <input
                type="text"
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                className="block w-full rounded-lg border-slate-300 text-sm"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold"
            >
              Tutup Shift Sekarang
            </button>
          </form>
        )}
      </section>

      {history.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200">
            <h3 className="text-sm font-semibold text-slate-900">Riwayat Shift Terakhir</h3>
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            {history.map((s) => (
              <div key={s.id} className="px-5 py-3 flex flex-wrap justify-between gap-2">
                <div>
                  <span className="font-semibold text-slate-900">{s.user?.name || "Kasir"}</span>{" "}
                  &middot; {formatDateTime(s.waktuBuka)}
                </div>
                <div className="tabular-nums text-slate-600">
                  Modal: Rp {formatRupiahNumber(s.modalAwal)} | Akhir:{" "}
                  {s.kasAkhirFisik !== null ? `Rp ${formatRupiahNumber(s.kasAkhirFisik)}` : "Aktif"}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
