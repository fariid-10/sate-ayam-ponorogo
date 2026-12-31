"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { orderService } from "@/services/orderService";
import { ApiError } from "@/services/apiClient";
import type { CustomerOrder, OrderStatus } from "@/types/order";
import { TableWrapper, formatDateTime, formatRupiahNumber } from "@/components/ui/Table";
import { useAdminPageHeader, useAdminShell } from "@/components/admin/AdminShellContext";

const STATUS_TABS: Array<{ value: "" | OrderStatus; label: string }> = [
  { value: "", label: "Semua" },
  { value: "MENUNGGU_BAYAR", label: "Menunggu Bayar" },
  { value: "DIPROSES", label: "Diproses" },
  { value: "SIAP_DIAMBIL", label: "Siap Diambil" },
  { value: "SELESAI", label: "Selesai" },
  { value: "DIBATALKAN", label: "Dibatalkan" },
];

const STATUS_BADGE: Record<OrderStatus, { label: string; cls: string }> = {
  MENUNGGU_BAYAR: {
    label: "Menunggu Bayar",
    cls: "bg-amber-50 text-amber-800 border-amber-200",
  },
  DIPROSES: {
    label: "Diproses",
    cls: "bg-neutral-900 text-white border-neutral-900",
  },
  SIAP_DIAMBIL: {
    label: "Siap Diambil",
    cls: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  SELESAI: {
    label: "Selesai",
    cls: "bg-neutral-100 text-neutral-700 border-neutral-200",
  },
  DIBATALKAN: {
    label: "Dibatalkan",
    cls: "bg-red-50 text-red-700 border-red-200",
  },
};

function normalizeWaHref(raw: string | null): string | null {
  if (!raw) return null;
  const digits = raw.replace(/\D/g, "");
  if (!digits) return null;
  const normalized = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
  return `https://wa.me/${normalized}`;
}

export default function AdminOnlineOrdersPage() {
  const { showSuccess, showError } = useAdminShell();
  const [filterStatus, setFilterStatus] = useState<"" | OrderStatus>("");
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);

  const loadOrders = useCallback(async () => {
    try {
      const res = await orderService.getOrdersQueue(filterStatus || undefined);
      setOrders(res.orders);
    } catch (err) {
      if (err instanceof ApiError) showError(err.message);
      else showError("Gagal memuat daftar pesanan online.");
    } finally {
      setLoading(false);
    }
  }, [filterStatus, showError]);

  const headerActions = useMemo(
    () => (
      <button
        type="button"
        onClick={() => {
          setLoading(true);
          loadOrders();
        }}
        className="px-3 py-1.5 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-800 text-xs sm:text-sm font-medium transition-colors"
      >
        Muat Ulang
      </button>
    ),
    [loadOrders]
  );

  useAdminPageHeader(
    "Pesanan Online (Self-Order)",
    "Pantau status pembayaran QRIS, sinkronisasi invoice penjualan, dan pemotongan stok bahan otomatis",
    headerActions
  );

  useEffect(() => {
    let active = true;
    orderService
      .getOrdersQueue(filterStatus || undefined)
      .then((res) => {
        if (active) setOrders(res.orders);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiError) showError(err.message);
        else showError("Gagal memuat daftar pesanan online.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filterStatus, showError]);

  const handleUpdateStatus = async (
    order: CustomerOrder,
    nextStatus: OrderStatus,
    statusBayar?: boolean
  ) => {
    setBusyId(order.id);
    try {
      const res = await orderService.updateOrderStatus(order.id, nextStatus, statusBayar);
      showSuccess(res.message);
      await loadOrders();
    } catch (err) {
      if (err instanceof ApiError) showError(err.message);
      else showError("Gagal memperbarui status pesanan.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Status Tabs */}
      <div className="bg-white border border-neutral-200 rounded-xl p-2 flex flex-wrap gap-1">
        {STATUS_TABS.map((tab) => {
          const active = filterStatus === tab.value;
          return (
            <button
              key={tab.value || "all"}
              type="button"
              onClick={() => {
                setLoading(true);
                setFilterStatus(tab.value);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                active
                  ? "bg-neutral-900 text-white"
                  : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Orders Table */}
      <section className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between">
          <h2 id="online-orders-heading" className="text-sm font-semibold text-neutral-950">
            Daftar Pesanan Pelanggan
          </h2>
          <span className="text-xs text-neutral-500 tabular-nums">{orders.length} pesanan</span>
        </div>

        <TableWrapper labelledBy="online-orders-heading">
          <table className="data-table responsive-stack text-sm">
            <thead className="bg-neutral-50 text-xs font-semibold uppercase tracking-wider text-neutral-500">
              <tr>
                <th scope="col" className="px-5 py-3 text-left border-b border-neutral-200">
                  Antrean &amp; Waktu
                </th>
                <th scope="col" className="px-4 py-3 text-left border-b border-neutral-200">
                  Pelanggan
                </th>
                <th scope="col" className="px-4 py-3 text-left border-b border-neutral-200">
                  Rincian Item
                </th>
                <th scope="col" className="px-4 py-3 text-right border-b border-neutral-200">
                  Total &amp; Metode
                </th>
                <th scope="col" className="px-4 py-3 text-left border-b border-neutral-200">
                  Status &amp; Invoice
                </th>
                <th scope="col" className="px-5 py-3 text-right border-b border-neutral-200">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-neutral-500">
                    Memuat pesanan online...
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-neutral-500">
                    Belum ada pesanan online pada status ini.
                  </td>
                </tr>
              ) : (
                orders.map((order) => {
                  const badge = STATUS_BADGE[order.statusPesanan];
                  const waHref = normalizeWaHref(order.noWhatsapp);
                  const isBusy = busyId === order.id;

                  return (
                    <tr key={order.id} className="hover:bg-neutral-50/70 align-top">
                      <th scope="row" className="px-5 py-3.5 whitespace-nowrap">
                        <div className="font-mono text-xs font-semibold text-neutral-950">
                          {order.nomorAntrean}
                        </div>
                        <div className="text-[11px] text-neutral-500 tabular-nums mt-0.5">
                          {formatDateTime(order.createdAt)}
                        </div>
                      </th>
                      <td data-label="Pelanggan" className="px-4 py-3.5">
                        <div className="font-medium text-neutral-950">{order.namaPelanggan}</div>
                        <div className="text-xs text-neutral-500">{order.tipePesanan}</div>
                        {waHref && (
                          <a
                            href={waHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-block mt-0.5 text-[11px] font-medium text-emerald-700 hover:underline"
                          >
                            Chat WA ({order.noWhatsapp})
                          </a>
                        )}
                      </td>
                      <td data-label="Item" className="px-4 py-3.5">
                        <div className="text-xs text-neutral-700 space-y-0.5">
                          {order.items.map((it) => (
                            <div key={it.id}>
                              <span className="font-semibold tabular-nums">{it.qty}x</span>{" "}
                              {it.product?.namaProduk || `Produk #${it.productId}`}
                            </div>
                          ))}
                          {order.catatan && (
                            <div className="text-[11px] text-amber-700 pt-1 max-w-xs">
                              {order.catatan}
                            </div>
                          )}
                        </div>
                      </td>
                      <td data-label="Total" className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="font-semibold text-neutral-950 tabular-nums">
                          Rp {formatRupiahNumber(order.totalBayar)}
                        </div>
                        <div className="text-[11px] text-neutral-500">
                          {order.metodePembayaran} &middot;{" "}
                          <span className={order.statusBayar ? "text-emerald-700 font-medium" : "text-amber-700"}>
                            {order.statusBayar ? "Lunas" : "Belum Bayar"}
                          </span>
                        </div>
                      </td>
                      <td data-label="Status" className="px-4 py-3.5">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                        <div className="mt-1.5 text-[11px]">
                          {order.saleId ? (
                            <Link
                              href={`/sales/${order.saleId}`}
                              className="text-emerald-700 hover:underline font-medium"
                            >
                              Tercatat Sale #{order.saleId}
                            </Link>
                          ) : (
                            <span className="text-neutral-400">Belum tercatat di Penjualan</span>
                          )}
                        </div>
                      </td>
                      <td data-label="Aksi" className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          {order.statusPesanan === "MENUNGGU_BAYAR" && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleUpdateStatus(order, "DIPROSES", true)}
                              className="px-2.5 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 disabled:opacity-50 text-white text-xs font-medium"
                            >
                              Proses &amp; Potong Stok
                            </button>
                          )}
                          {order.statusPesanan === "DIPROSES" && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleUpdateStatus(order, "SIAP_DIAMBIL")}
                              className="px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white text-xs font-medium"
                            >
                              Siap Diambil
                            </button>
                          )}
                          {order.statusPesanan === "SIAP_DIAMBIL" && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleUpdateStatus(order, "SELESAI")}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-medium"
                            >
                              Selesaikan
                            </button>
                          )}
                          {(order.statusPesanan === "MENUNGGU_BAYAR" ||
                            order.statusPesanan === "DIPROSES") &&
                            !order.saleId && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleUpdateStatus(order, "DIBATALKAN")}
                                className="px-2.5 py-1.5 rounded-lg border border-red-200 bg-white hover:bg-red-50 disabled:opacity-50 text-red-700 text-xs font-medium"
                              >
                                Batalkan
                              </button>
                            )}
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
  );
}
