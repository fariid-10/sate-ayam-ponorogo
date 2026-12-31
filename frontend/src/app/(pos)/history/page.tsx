"use client";

import { useCallback, useEffect, useState } from "react";
import { orderService } from "@/services/orderService";
import { ApiError } from "@/services/apiClient";
import type { SaleRecord } from "@/types/order";
import ReceiptThermal, { type ThermalReceiptData } from "@/components/pos/ReceiptThermal";
import Modal from "@/components/ui/Modal";
import { formatDateTime, formatRupiahNumber } from "@/components/ui/Table";

export default function PosShiftHistoryPage() {
  const [sales, setSales] = useState<SaleRecord[]>([]);
  const [activeShiftId, setActiveShiftId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [reprintReceipt, setReprintReceipt] = useState<ThermalReceiptData | null>(null);
  const [voidTarget, setVoidTarget] = useState<SaleRecord | null>(null);
  const [voidReason, setVoidReason] = useState("");
  const [submittingVoid, setSubmittingVoid] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const loadHistory = useCallback(() => {
    orderService
      .getShiftHistory()
      .then((res) => {
        setSales(res.sales);
        setActiveShiftId(res.activeShiftId);
      })
      .catch(() => {
        setFeedback({ type: "err", text: "Gagal memuat riwayat struk shift." });
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const openReprint = (sale: SaleRecord) => {
    setReprintReceipt({
      nomorInvoice: sale.nomor_invoice,
      tanggal: sale.created_at,
      kasir: sale.user?.name || "Kasir",
      metode: sale.metode_pembayaran,
      tipePesanan: sale.tipe_pesanan,
      namaPelanggan: sale.nama_pelanggan,
      items: sale.items.map((it) => ({
        nama: it.product?.nama_produk || `Menu #${it.product_id}`,
        qty: it.qty_terjual,
        harga: it.harga_satuan,
        subtotal: it.subtotal,
      })),
      total: sale.total_pemasukan,
      dibayar: sale.uang_diterima ?? undefined,
      isReprint: true,
    });
  };

  const handleRequestVoid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!voidTarget || submittingVoid) return;
    setSubmittingVoid(true);
    setFeedback(null);
    try {
      const res = await orderService.requestSaleVoid(voidTarget.id, voidReason.trim());
      setFeedback({ type: "ok", text: res.message });
      setVoidTarget(null);
      setVoidReason("");
      loadHistory();
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof ApiError ? err.message : "Gagal mengirim permintaan void.",
      });
    } finally {
      setSubmittingVoid(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-lg font-bold text-slate-900">
            Riwayat Struk Shift {activeShiftId ? `#${activeShiftId}` : "Hari Ini"} (Read-Only)
          </h1>
          <p className="text-xs text-slate-500">
            Hanya untuk cetak ulang struk (Reprint) jika kertas printer bermasalah atau mengajukan
            Request Void ke Admin.
          </p>
        </div>
        <button
          type="button"
          onClick={loadHistory}
          className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 self-start sm:self-auto"
        >
          Segarkan
        </button>
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-xl border text-xs font-medium ${
            feedback.type === "err"
              ? "bg-red-50 border-red-200 text-red-700"
              : "bg-emerald-50 border-emerald-200 text-emerald-800"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
          Memuat daftar struk transaksi...
        </div>
      ) : sales.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
          Belum ada transaksi pada shift ini.
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-3 px-4 font-semibold">No. Invoice</th>
                  <th className="py-3 px-4 font-semibold">Waktu</th>
                  <th className="py-3 px-4 font-semibold">Tipe / Pelanggan</th>
                  <th className="py-3 px-4 font-semibold">Metode</th>
                  <th className="py-3 px-4 font-semibold text-right">Total</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sales.map((sale) => (
                  <tr key={sale.id} className={sale.is_voided ? "bg-red-50/40" : ""}>
                    <td className="py-3 px-4 font-mono font-bold text-slate-900">
                      {sale.nomor_invoice}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {formatDateTime(sale.created_at)}
                    </td>
                    <td className="py-3 px-4 text-slate-700">
                      {sale.tipe_pesanan || "Dine-in"}
                      {sale.nama_pelanggan ? ` • ${sale.nama_pelanggan}` : ""}
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
                        {sale.metode_pembayaran}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-bold tabular-nums text-slate-900">
                      Rp {formatRupiahNumber(sale.total_pemasukan)}
                    </td>
                    <td className="py-3 px-4">
                      {sale.is_voided ? (
                        <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 font-bold text-[10px]">
                          VOID
                        </span>
                      ) : sale.void_status === "PENDING" ? (
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold text-[10px]">
                          Menunggu Void Admin
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-bold text-[10px]">
                          Lunas
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openReprint(sale)}
                        className="px-3 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-white font-semibold text-[11px]"
                      >
                        Cetak Ulang
                      </button>
                      {!sale.is_voided && sale.void_status !== "PENDING" && (
                        <button
                          type="button"
                          onClick={() => {
                            setVoidTarget(sale);
                            setVoidReason("");
                          }}
                          className="px-3 py-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 font-semibold text-[11px]"
                        >
                          Request Void
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={Boolean(reprintReceipt)} onClose={() => setReprintReceipt(null)}>
        {reprintReceipt && (
          <ReceiptThermal
            receipt={reprintReceipt}
            onClose={() => setReprintReceipt(null)}
            primaryActionLabel="Tutup"
          />
        )}
      </Modal>

      <Modal open={Boolean(voidTarget)} onClose={() => setVoidTarget(null)}>
        {voidTarget && (
          <form onSubmit={handleRequestVoid} className="p-6 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">
              Ajukan Permintaan Void ke Admin
            </h3>
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
              Transaksi lunas <strong>{voidTarget.nomor_invoice}</strong> (Rp{" "}
              {formatRupiahNumber(voidTarget.total_pemasukan)}) tidak dapat dihapus oleh kasir.
              Permintaan Void akan diteruskan ke Admin untuk persetujuan.
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Alasan Void <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={3}
                minLength={5}
                required
                value={voidReason}
                onChange={(e) => setVoidReason(e.target.value)}
                placeholder="Misal: Salah input jumlah tusuk sate dari 2 porsi menjadi 20 porsi"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setVoidTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submittingVoid || voidReason.trim().length < 5}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold disabled:opacity-50"
              >
                {submittingVoid ? "Mengirim..." : "Kirim Request Void"}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
