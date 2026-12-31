"use client";

import { useCallback, useEffect, useState } from "react";
import { orderService } from "@/services/orderService";
import { ApiError } from "@/services/apiClient";
import { useRealtimePos } from "@/hooks/useRealtimePos";
import { useAuth } from "@/hooks/useAuth";
import type { CustomerOrder, OrderStatus } from "@/types/order";
import Modal from "@/components/ui/Modal";
import ReceiptThermal, { type ThermalReceiptData } from "@/components/pos/ReceiptThermal";
import { formatDateTime, formatRupiahNumber } from "@/components/ui/Table";

const COLUMNS: Array<{ key: OrderStatus; title: string; badgeClass: string }> = [
  {
    key: "MENUNGGU_BAYAR",
    title: "Menunggu Bayar",
    badgeClass: "bg-amber-100 text-amber-800",
  },
  {
    key: "DIPROSES",
    title: "Sedang Dibakar",
    badgeClass: "bg-neutral-900 text-white",
  },
  {
    key: "SIAP_DIAMBIL",
    title: "Siap Disajikan",
    badgeClass: "bg-emerald-100 text-emerald-800",
  },
];

function formatOrderLocationBadge(order: CustomerOrder): string {
  if (order.tipePesanan === "Takeaway") {
    return `Takeaway${order.waktuAmbil ? ` · Ambil ${order.waktuAmbil}` : ""}`;
  }
  return `Dine-In${order.nomorMeja ? ` · Meja #${order.nomorMeja}` : ""}`;
}

function formatElapsed(createdAt: string, nowMs: number): { text: string; urgent: "normal" | "warn" | "late" } {
  const diffSec = Math.max(0, Math.floor((nowMs - new Date(createdAt).getTime()) / 1000));
  const mins = Math.floor(diffSec / 60);
  const secs = diffSec % 60;
  const text = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  const urgent = mins >= 20 ? "late" : mins >= 10 ? "warn" : "normal";
  return { text, urgent };
}

export default function PosOrdersQueuePage() {
  const { user } = useAuth(false);
  const [activeTab, setActiveTab] = useState<"active" | "completed_today">("active");
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [completedToday, setCompletedToday] = useState<CustomerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [busyId, setBusyId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [receipt, setReceipt] = useState<ThermalReceiptData | null>(null);

  const loadOrders = useCallback(() => {
    Promise.all([
      orderService.getOrdersQueue(),
      orderService.getOrdersQueue("SELESAI", true),
    ])
      .then(([activeRes, doneRes]) => {
        setOrders(activeRes.orders);
        setCompletedToday(doneRes.orders);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadOrders();
    const syncTimer = setInterval(loadOrders, 15000);
    return () => clearInterval(syncTimer);
  }, [loadOrders]);

  useEffect(() => {
    const tick = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(tick);
  }, []);

  const { connected } = useRealtimePos(loadOrders);

  const handleAdvance = async (order: CustomerOrder, nextStatus: OrderStatus) => {
    setFeedback(null);
    setBusyId(order.id);
    try {
      const res = await orderService.updateOrderStatus(
        order.id,
        nextStatus,
        nextStatus === "DIPROSES" ? true : undefined
      );
      setFeedback({ type: "ok", text: res.message });
      loadOrders();
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof ApiError ? err.message : "Gagal memperbarui status pesanan.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmQris = async (order: CustomerOrder) => {
    setFeedback(null);
    setBusyId(order.id);
    try {
      const res = await orderService.confirmQrisPayment(order.nomorAntrean);
      setFeedback({ type: "ok", text: res.message });
      loadOrders();
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof ApiError ? err.message : "Gagal mengonfirmasi pembayaran QRIS.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const openTicket = (order: CustomerOrder, judulStruk: string) => {
    setReceipt({
      judulStruk,
      nomorInvoice: order.nomorAntrean,
      tanggal: order.createdAt,
      kasir: user?.name || "Kasir",
      metode: order.metodePembayaran,
      pelanggan: order.namaPelanggan,
      infoLokasi: formatOrderLocationBadge(order),
      catatan: order.catatan || undefined,
      items: order.items.map((i) => ({
        nama: i.product?.namaProduk || `Produk #${i.productId}`,
        qty: i.qty,
        harga: i.hargaSatuan,
        subtotal: i.subtotal,
      })),
      total: order.totalBayar,
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-900">Antrean Pesanan Pelanggan (Self-Order)</h1>
          <p className="text-xs text-slate-500">
            Status berubah secara real-time saat pesanan baru masuk atau kasir memperbarui tahap bakar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold ${
              connected
                ? "bg-emerald-100 text-emerald-800"
                : "bg-amber-100 text-amber-800"
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                connected ? "bg-emerald-500 animate-pulse" : "bg-amber-500"
              }`}
            />
            {connected ? "Auto-Sync Real-time" : "Sinkronisasi Berkala"}
          </span>

          <div className="inline-flex rounded-lg border border-slate-300 bg-slate-100 p-0.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setActiveTab("active")}
              className={`px-3 py-1.5 rounded-md cursor-pointer ${
                activeTab === "active"
                  ? "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Antrean Aktif
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("completed_today")}
              className={`px-3 py-1.5 rounded-md cursor-pointer ${
                activeTab === "completed_today"
                  ? "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Selesai Hari Ini ({completedToday.length})
            </button>
          </div>

          <button
            type="button"
            onClick={loadOrders}
            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            Muat Ulang
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`px-4 py-2.5 rounded-xl border text-xs font-medium flex items-center justify-between gap-2 ${
            feedback.type === "ok"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="font-bold opacity-70 hover:opacity-100 cursor-pointer"
          >
            &times;
          </button>
        </div>
      )}

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
          Memuat antrean pesanan...
        </div>
      ) : activeTab === "completed_today" ? (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          {completedToday.length === 0 ? (
            <p className="text-xs text-slate-500 py-10 text-center">
              Belum ada pesanan self-order yang selesai hari ini.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {completedToday.map((order) => (
                <div
                  key={order.id}
                  className="p-4 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50/70"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-900">
                        {order.nomorAntrean}
                      </span>
                      <span className="text-sm font-bold text-slate-900">{order.namaPelanggan}</span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                        {formatOrderLocationBadge(order)}
                      </span>
                    </div>
                    <div className="text-xs text-slate-600">
                      {order.items.map((i) => `${i.qty}x ${i.product?.namaProduk}`).join(", ")}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {formatDateTime(order.createdAt)} &middot; {order.metodePembayaran}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-extrabold text-sm text-slate-900 tabular-nums">
                      Rp {formatRupiahNumber(order.totalBayar)}
                    </span>
                    <button
                      type="button"
                      onClick={() => openTicket(order, "STRUK PESANAN")}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                    >
                      Cetak Ulang Struk
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {COLUMNS.map((col) => {
            const colOrders = orders.filter((o) => o.statusPesanan === col.key);
            return (
              <div
                key={col.key}
                className="bg-slate-200/60 border border-slate-200 rounded-2xl p-4 space-y-3 min-h-[420px]"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-900">{col.title}</h2>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-bold tabular-nums ${col.badgeClass}`}
                  >
                    {colOrders.length}
                  </span>
                </div>

                {colOrders.length === 0 ? (
                  <p className="text-xs text-slate-500 py-8 text-center">Kosong</p>
                ) : (
                  colOrders.map((order) => {
                    const hasStockWarning = Boolean(order.catatan?.includes("[PERINGATAN STOK"));
                    const isBusy = busyId === order.id;
                    const elapsed = formatElapsed(order.createdAt, nowMs);

                    return (
                      <div
                        key={order.id}
                        className={`bg-white border rounded-xl p-4 shadow-2xs space-y-2.5 ${
                          hasStockWarning ? "border-rose-400 ring-1 ring-rose-200" : "border-slate-200"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-mono text-xs font-bold text-neutral-950">
                              {order.nomorAntrean}
                            </div>
                            <div className="font-bold text-sm text-neutral-950">
                              {order.namaPelanggan}
                            </div>
                          </div>
                          <div className="flex flex-col items-end gap-1 shrink-0">
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                order.statusBayar
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              {order.statusBayar ? "LUNAS" : "BELUM BAYAR"}
                            </span>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full tabular-nums ${
                                elapsed.urgent === "late"
                                  ? "bg-red-100 text-red-700"
                                  : elapsed.urgent === "warn"
                                    ? "bg-amber-100 text-amber-800"
                                    : "bg-slate-100 text-slate-700"
                              }`}
                            >
                              Tunggu {elapsed.text}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          <span className="font-semibold px-2 py-0.5 rounded bg-slate-900 text-white">
                            {formatOrderLocationBadge(order)}
                          </span>
                          <span className="font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                            {order.metodePembayaran}
                          </span>
                        </div>

                        {hasStockWarning && (
                          <div className="p-2 rounded-lg bg-rose-50 border border-rose-200 text-[11px] font-semibold text-rose-800">
                            Perhatian: Ada kendala stok bahan dari konfirmasi otomatis. Segera koordinasi ke dapur/admin!
                          </div>
                        )}

                        <div className="text-xs text-slate-700 space-y-1 border-y border-slate-100 py-2">
                          {order.items.map((item) => (
                            <div key={item.id} className="flex justify-between gap-2">
                              <span>
                                <strong className="text-sm">{item.qty}x</strong>{" "}
                                {item.product?.namaProduk}
                              </span>
                              <span className="tabular-nums shrink-0">
                                Rp {formatRupiahNumber(item.subtotal)}
                              </span>
                            </div>
                          ))}
                          {order.catatan && (
                            <div className="text-[11px] text-amber-800 bg-amber-50/70 rounded px-2 py-1 mt-1">
                              Catatan: {order.catatan}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-400">{formatDateTime(order.createdAt)}</span>
                          <span className="font-extrabold text-slate-900 tabular-nums">
                            Rp {formatRupiahNumber(order.totalBayar)}
                          </span>
                        </div>

                        <div className="flex flex-wrap gap-2 pt-1">
                          {order.statusPesanan === "MENUNGGU_BAYAR" &&
                            order.metodePembayaran === "QRIS" &&
                            !order.statusBayar && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleConfirmQris(order)}
                                className="flex-1 py-2 px-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-semibold transition-colors cursor-pointer"
                              >
                                {isBusy ? "Memproses..." : "Konfirmasi Lunas QRIS"}
                              </button>
                            )}
                          {order.statusPesanan === "MENUNGGU_BAYAR" &&
                            order.metodePembayaran !== "QRIS" && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleAdvance(order, "DIPROSES")}
                                className="flex-1 py-2 px-2.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 disabled:opacity-50 text-white text-xs font-semibold transition-colors cursor-pointer"
                              >
                                {isBusy ? "Memproses..." : "Terima & Bakar (Potong Stok)"}
                              </button>
                            )}
                          {order.statusPesanan === "DIPROSES" && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleAdvance(order, "SIAP_DIAMBIL")}
                              className="flex-1 py-2 px-2.5 rounded-lg bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                            >
                              {isBusy ? "Memproses..." : "Tandai Siap Diambil"}
                            </button>
                          )}
                          {order.statusPesanan === "SIAP_DIAMBIL" && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleAdvance(order, "SELESAI")}
                              className="flex-1 py-2 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                            >
                              {isBusy ? "Memproses..." : "Selesaikan Pesanan"}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openTicket(order, "TIKET DAPUR")}
                            className="py-2 px-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
                          >
                            Tiket
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            );
          })}
        </div>
      )}

      <Modal open={Boolean(receipt)} onClose={() => setReceipt(null)}>
        {receipt && (
          <ReceiptThermal
            receipt={receipt}
            onClose={() => setReceipt(null)}
            primaryActionLabel="Tutup"
          />
        )}
      </Modal>
    </div>
  );
}
