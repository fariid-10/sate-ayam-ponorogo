"use client";

import { useCallback, useEffect, useState } from "react";
import { orderService } from "@/services/orderService";
import { useRealtimePos } from "@/hooks/useRealtimePos";
import type { CustomerOrder, OrderStatus } from "@/types/order";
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

export default function PosOrdersQueuePage() {
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [loading, setLoading] = useState(true);

  const loadOrders = useCallback(() => {
    orderService
      .getOrdersQueue()
      .then((res) => setOrders(res.orders))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  useRealtimePos(loadOrders);

  const handleAdvance = async (order: CustomerOrder, nextStatus: OrderStatus) => {
    await orderService.updateOrderStatus(
      order.id,
      nextStatus,
      nextStatus === "DIPROSES" ? true : undefined
    );
    loadOrders();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-slate-900">Antrean Pesanan Pelanggan (Self-Order)</h1>
          <p className="text-xs text-slate-500">
            Status berubah secara real-time saat pelanggan membayar QRIS atau kasir memperbarui tahap bakar.
          </p>
        </div>
        <button
          type="button"
          onClick={loadOrders}
          className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
        >
          Muat Ulang
        </button>
      </div>

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
          Memuat antrean pesanan...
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
                  colOrders.map((order) => (
                    <div
                      key={order.id}
                      className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-2.5"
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
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                          {order.tipePesanan} &middot; {order.metodePembayaran}
                        </span>
                      </div>

                      <div className="text-xs text-slate-700 space-y-0.5 border-y border-slate-100 py-2">
                        {order.items.map((item) => (
                          <div key={item.id} className="flex justify-between">
                            <span>
                              <strong>{item.qty}x</strong> {item.product?.namaProduk}
                            </span>
                            <span className="tabular-nums">
                              Rp {formatRupiahNumber(item.subtotal)}
                            </span>
                          </div>
                        ))}
                        {order.catatan && (
                          <div className="text-[11px] text-amber-700 pt-1">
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

                      <div className="flex gap-2 pt-1">
                        {order.statusPesanan === "MENUNGGU_BAYAR" && (
                          <button
                            type="button"
                            onClick={() => handleAdvance(order, "DIPROSES")}
                            className="flex-1 py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-semibold transition-colors"
                          >
                            Terima &amp; Bakar (Potong Stok)
                          </button>
                        )}
                        {order.statusPesanan === "DIPROSES" && (
                          <button
                            type="button"
                            onClick={() => handleAdvance(order, "SIAP_DIAMBIL")}
                            className="flex-1 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold"
                          >
                            Tandai Siap Diambil
                          </button>
                        )}
                        {order.statusPesanan === "SIAP_DIAMBIL" && (
                          <button
                            type="button"
                            onClick={() => handleAdvance(order, "SELESAI")}
                            className="flex-1 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                          >
                            Selesaikan Pesanan
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
