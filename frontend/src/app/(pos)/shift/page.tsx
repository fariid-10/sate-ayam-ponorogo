"use client";

import { useCallback, useEffect, useState } from "react";
import { orderService } from "@/services/orderService";
import { ApiError } from "@/services/apiClient";
import { useAuth } from "@/hooks/useAuth";
import type { CashierShift } from "@/types/order";
import { formatDateTime, formatRupiahNumber } from "@/components/ui/Table";

const PETTY_CATEGORIES = [
  "Gas LPG",
  "Es Batu",
  "Plastik & Kemasan",
  "Bahan Tambahan",
  "Operasional Laci",
] as const;

type PettyCategory = (typeof PETTY_CATEGORIES)[number];

export default function PosShiftPage() {
  const { isAdmin, loading: authLoading } = useAuth(false);
  const [activeShift, setActiveShift] = useState<CashierShift | null>(null);
  const [history, setHistory] = useState<CashierShift[]>([]);
  const [defaultOpeningCash, setDefaultOpeningCash] = useState<number>(200000);
  const [configInput, setConfigInput] = useState<string>("200000");
  const [recap, setRecap] = useState<{
    cashToday: number;
    nonCashToday: number;
    totalTransactions: number;
    pettyCashToday: number;
  } | null>(null);

  const [loading, setLoading] = useState(true);
  const [modalAwal, setModalAwal] = useState("200000");
  const [kasAkhir, setKasAkhir] = useState("");
  const [catatan, setCatatan] = useState("");

  // Petty cash state
  const [pettyKategori, setPettyKategori] = useState<PettyCategory>("Gas LPG");
  const [pettyNominal, setPettyNominal] = useState("");
  const [pettyKeterangan, setPettyKeterangan] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const loadShift = useCallback(() => {
    orderService
      .getCurrentShift()
      .then((res) => {
        setActiveShift(res.activeShift);
        setHistory(res.history);
        setDefaultOpeningCash(res.defaultOpeningCash ?? 200000);
        setConfigInput(String(res.defaultOpeningCash ?? 200000));
        setModalAwal(String(res.defaultOpeningCash ?? 200000));
        setRecap(res.recap);
      })
      .catch(() => {
        setMessage({ type: "err", text: "Gagal memuat data shift kasir." });
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadShift();
  }, [loadShift]);

  const handleSaveDefaultConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || submitting) return;
    setSubmitting(true);
    setMessage(null);
    try {
      const res = await orderService.updateShiftConfig(Number(configInput));
      setMessage({ type: "ok", text: res.message });
      loadShift();
    } catch (err) {
      setMessage({
        type: "err",
        text: err instanceof ApiError ? err.message : "Gagal menyimpan standar modal awal.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenShift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setMessage(null);
    try {
      const amount = isAdmin ? Number(modalAwal) : defaultOpeningCash;
      const res = await orderService.openShift(amount, catatan || undefined);
      setMessage({ type: "ok", text: res.message });
      setCatatan("");
      loadShift();
    } catch (err) {
      setMessage({
        type: "err",
        text: err instanceof ApiError ? err.message : "Gagal membuka shift.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleRecordPettyCash = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeShift || submitting) return;
    setSubmitting(true);
    setMessage(null);
    try {
      const res = await orderService.recordShiftExpense(activeShift.id, {
        kategori: pettyKategori,
        nominal: Number(pettyNominal),
        keterangan: pettyKeterangan.trim(),
      });
      setMessage({ type: "ok", text: res.message });
      setPettyNominal("");
      setPettyKeterangan("");
      loadShift();
    } catch (err) {
      setMessage({
        type: "err",
        text: err instanceof ApiError ? err.message : "Gagal mencatat pengeluaran laci.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCloseShift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeShift || submitting) return;
    if (kasAkhir.trim() === "") {
      setMessage({ type: "err", text: "Masukkan setoran uang fisik laci sebelum menutup shift." });
      return;
    }
    setSubmitting(true);
    setMessage(null);
    try {
      const res = await orderService.closeShift(
        activeShift.id,
        Number(kasAkhir),
        catatan || undefined
      );
      setMessage({ type: "ok", text: res.message });
      setKasAkhir("");
      setCatatan("");
      loadShift();
    } catch (err) {
      setMessage({
        type: "err",
        text: err instanceof ApiError ? err.message : "Gagal menutup shift.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || authLoading) {
    return (
      <div className="max-w-5xl mx-auto bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
        Memuat status shift &amp; keamanan laci...
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {message && (
        <div
          className={`p-4 rounded-xl border text-sm font-medium ${
            message.type === "err"
              ? "bg-red-50 border-red-200 text-red-700"
              : "bg-emerald-50 border-emerald-200 text-emerald-800"
          }`}
        >
          {message.text}
        </div>
      )}

      {/* Admin-only Real-time Revenue Cards (Hidden from Cashier for Blind Closing) */}
      {isAdmin && recap && (
        <section className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Kas Tunai Hari Ini
            </div>
            <div className="mt-1.5 text-xl font-bold text-emerald-600 tabular-nums">
              Rp {formatRupiahNumber(recap.cashToday)}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              QRIS &amp; Transfer Hari Ini
            </div>
            <div className="mt-1.5 text-xl font-bold text-neutral-950 tabular-nums">
              Rp {formatRupiahNumber(recap.nonCashToday)}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Kas Keluar Laci
            </div>
            <div className="mt-1.5 text-xl font-bold text-amber-600 tabular-nums">
              Rp {formatRupiahNumber(recap.pettyCashToday)}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Transaksi Hari Ini
            </div>
            <div className="mt-1.5 text-xl font-bold text-slate-900 tabular-nums">
              {recap.totalTransactions} invoice
            </div>
          </div>
        </section>
      )}

      {/* Admin-only Default Opening Cash Config */}
      {isAdmin && (
        <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs">
          <form
            onSubmit={handleSaveDefaultConfig}
            className="flex flex-col sm:flex-row sm:items-end justify-between gap-4"
          >
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Pengaturan Standar Modal Kas Awal (Admin)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Nominal ini dikunci otomatis (read-only) ketika akun Kasir membuka shift.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={0}
                value={configInput}
                onChange={(e) => setConfigInput(e.target.value)}
                required
                className="w-40 rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
              />
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-semibold disabled:opacity-50"
              >
                Simpan Standar
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Active Shift / Open Shift / Blind Closing & Petty Cash */}
      {!activeShift ? (
        <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xs">
          <form onSubmit={handleOpenShift} className="space-y-4 max-w-md">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Buka Shift Kasir</h2>
              <p className="text-xs text-slate-500 mt-1">
                Pastikan uang pecahan di laci sesuai sebelum menekan tombol Buka Shift.
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Modal Kas Awal (Rp)
                </label>
                {!isAdmin && (
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                    Terkunci oleh Admin
                  </span>
                )}
              </div>
              <input
                type="number"
                min={0}
                value={isAdmin ? modalAwal : defaultOpeningCash}
                readOnly={!isAdmin}
                onChange={(e) => {
                  if (isAdmin) setModalAwal(e.target.value);
                }}
                required
                className={`w-full rounded-lg border px-3 py-2 text-sm font-semibold tabular-nums ${
                  isAdmin
                    ? "border-slate-300 bg-white text-slate-900"
                    : "border-slate-200 bg-slate-100 text-slate-600 cursor-not-allowed"
                }`}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Catatan Kondisi Laci (Opsional)
              </label>
              <input
                type="text"
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                placeholder="Misal: Uang receh lengkap, printer siap"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-semibold transition-colors disabled:opacity-50"
            >
              {submitting ? "Memproses..." : "Buka Shift"}
            </button>
          </form>
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Blind Closing Form */}
          <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xs">
            <form onSubmit={handleCloseShift} className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">
                    Shift Aktif • {activeShift.userKodeAkun || activeShift.user?.kodeAkun ? `${activeShift.userKodeAkun || activeShift.user?.kodeAkun} · ` : ""}
                    {activeShift.user?.name || "Kasir"}
                  </span>
                  <h2 className="text-lg font-bold text-slate-900 mt-2">
                    Tutup Shift (Blind Closing)
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Dibuka: {formatDateTime(activeShift.waktuBuka)} • Modal Awal: Rp{" "}
                    {formatRupiahNumber(activeShift.modalAwal)}
                  </p>
                </div>
              </div>

              {!isAdmin && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
                  Hitung seluruh uang tunai fisik di laci secara teliti. Total omzet sistem
                  disembunyikan untuk menjaga objektivitas setoran.
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Setoran Uang Fisik Laci (Rp) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  min={0}
                  value={kasAkhir}
                  onChange={(e) => setKasAkhir(e.target.value)}
                  required
                  placeholder="Masukkan hasil hitung uang fisik laci..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-semibold tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Catatan Penutupan Shift
                </label>
                <input
                  type="text"
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  placeholder="Catatan serah terima atau kendala laci..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full px-5 py-2.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors disabled:opacity-50"
              >
                {submitting ? "Menyimpan Setoran..." : "Tutup Shift & Kirim Setoran"}
              </button>
            </form>
          </section>

          {/* Controlled Petty Cash / Pengeluaran Laci */}
          <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xs space-y-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Catat Pengeluaran Laci (Petty Cash)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Setiap pengambilan uang laci (gas LPG, es batu, plastik, dll.) wajib dicatat
                ke audit log.
              </p>
            </div>

            <form onSubmit={handleRecordPettyCash} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kategori
                  </label>
                  <select
                    value={pettyKategori}
                    onChange={(e) => setPettyKategori(e.target.value as PettyCategory)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium bg-white"
                  >
                    {PETTY_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nominal (Rp)
                  </label>
                  <input
                    type="number"
                    min={100}
                    value={pettyNominal}
                    onChange={(e) => setPettyNominal(e.target.value)}
                    required
                    placeholder="22000"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Keterangan Jelas
                </label>
                <input
                  type="text"
                  minLength={3}
                  value={pettyKeterangan}
                  onChange={(e) => setPettyKeterangan(e.target.value)}
                  required
                  placeholder="Misal: Beli 1 tabung gas LPG 3kg di warung depan"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-semibold transition-colors disabled:opacity-50"
              >
                Catat Pengeluaran Laci
              </button>
            </form>

            {/* Petty Cash Audit List for Active Shift */}
            <div className="border-t border-slate-200 pt-3">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-2">
                <span>Log Kas Keluar Shift Ini</span>
                <span className="tabular-nums text-amber-700">
                  Total: Rp {formatRupiahNumber(activeShift.pettyCashTotal ?? 0)}
                </span>
              </div>
              {!activeShift.shiftExpenses || activeShift.shiftExpenses.length === 0 ? (
                <p className="text-xs text-slate-400 py-2">Belum ada pengeluaran laci.</p>
              ) : (
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {activeShift.shiftExpenses.map((exp) => (
                    <div
                      key={exp.id}
                      className="flex items-center justify-between text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
                    >
                      <div>
                        <span className="font-semibold text-slate-800">{exp.kategori}</span>
                        <span className="text-slate-500"> — {exp.keterangan}</span>
                      </div>
                      <span className="font-bold text-slate-900 tabular-nums shrink-0 ml-2">
                        Rp {formatRupiahNumber(exp.nominal)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {/* Shift History Table */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xs">
        <h3 className="text-sm font-bold text-slate-900 mb-3">
          {isAdmin ? "Riwayat Shift & Rekonsiliasi Selisih Kas" : "Riwayat Shift Terakhir"}
        </h3>
        {history.length === 0 ? (
          <p className="text-xs text-slate-500">Belum ada riwayat shift.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 font-semibold">Akun &amp; Waktu</th>
                  <th className="py-2 pr-3 font-semibold text-right">Modal Awal</th>
                  {isAdmin && (
                    <>
                      <th className="py-2 pr-3 font-semibold text-right">Tunai</th>
                      <th className="py-2 pr-3 font-semibold text-right">Non-Tunai</th>
                    </>
                  )}
                  <th className="py-2 pr-3 font-semibold text-right">Kas Keluar</th>
                  {isAdmin && (
                    <th className="py-2 pr-3 font-semibold text-right">Kas Seharusnya</th>
                  )}
                  <th className="py-2 pr-3 font-semibold text-right">Setoran Fisik</th>
                  {isAdmin && (
                    <th className="py-2 font-semibold text-right">Selisih</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {history.map((s) => {
                  const disc = s.discrepancy ?? s.variance ?? null;
                  const openerCode = s.userKodeAkun || s.user?.kodeAkun;
                  const closerCode = s.closedByKodeAkun || s.closedBy?.kodeAkun;
                  return (
                    <tr key={s.id}>
                      <td className="py-2.5 pr-3">
                        <div className="font-medium text-slate-800">
                          {openerCode ? `${openerCode} · ` : ""}
                          {s.user?.name || `User #${s.userId}`}
                        </div>
                        <div className="text-[11px] text-slate-500 tabular-nums">
                          {formatDateTime(s.waktuBuka)}
                          {s.waktuTutup ? ` – ${formatDateTime(s.waktuTutup)}` : " (Aktif)"}
                        </div>
                        {s.waktuTutup && (closerCode || s.closedBy?.name) && (
                          <div className="text-[11px] text-slate-500">
                            Ditutup: {closerCode ? `${closerCode} · ` : ""}
                            {s.closedBy?.name || s.user?.name || "—"}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 pr-3 text-right tabular-nums">
                        Rp {formatRupiahNumber(s.modalAwal)}
                      </td>
                      {isAdmin && (
                        <>
                          <td className="py-2.5 pr-3 text-right tabular-nums">
                            Rp {formatRupiahNumber(s.cashSales ?? 0)}
                          </td>
                          <td className="py-2.5 pr-3 text-right tabular-nums text-slate-600">
                            Rp {formatRupiahNumber(s.nonCashSales ?? 0)}
                          </td>
                        </>
                      )}
                      <td className="py-2.5 pr-3 text-right tabular-nums text-amber-700">
                        Rp {formatRupiahNumber(s.pettyCashTotal ?? 0)}
                      </td>
                      {isAdmin && (
                        <td className="py-2.5 pr-3 text-right tabular-nums font-medium">
                          {s.expectedCash !== null && s.expectedCash !== undefined
                            ? `Rp ${formatRupiahNumber(s.expectedCash)}`
                            : "—"}
                        </td>
                      )}
                      <td className="py-2.5 pr-3 text-right tabular-nums font-semibold">
                        {s.kasAkhirFisik !== null
                          ? `Rp ${formatRupiahNumber(s.kasAkhirFisik)}`
                          : "—"}
                      </td>
                      {isAdmin && (
                        <td className="py-2.5 text-right tabular-nums font-bold">
                          {disc === null ? (
                            "—"
                          ) : disc === 0 ? (
                            <span className="text-emerald-600">Pas (Rp 0)</span>
                          ) : disc > 0 ? (
                            <span className="text-blue-600">
                              +Rp {formatRupiahNumber(disc)}
                            </span>
                          ) : (
                            <span className="text-red-600">
                              -Rp {formatRupiahNumber(Math.abs(disc))}
                            </span>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
