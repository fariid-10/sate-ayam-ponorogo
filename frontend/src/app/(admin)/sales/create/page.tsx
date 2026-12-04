"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { orderService } from "@/services/orderService";
import { ApiError } from "@/services/apiClient";
import type { Product } from "@/types/product";
import type { PaymentMethod } from "@/types/order";
import { formatRupiahNumber, formatStockValue, todayIsoDate } from "@/components/ui/Table";
import { useAdminPageHeader, useAdminShell } from "@/components/admin/AdminShellContext";

interface SaleFormRow {
  product_id: string;
  qty_terjual: number;
}

export default function SaleCreatePage() {
  const router = useRouter();
  const { showSuccess, showError, refreshAuth } = useAdminShell();

  const [products, setProducts] = useState<Product[]>([]);
  const [tanggalTransaksi, setTanggalTransaksi] = useState(todayIsoDate());
  const [metodePembayaran, setMetodePembayaran] = useState<PaymentMethod>("Tunai");
  const [catatan, setCatatan] = useState("");
  const [rows, setRows] = useState<SaleFormRow[]>([{ product_id: "", qty_terjual: 1 }]);
  const [submitting, setSubmitting] = useState(false);

  useAdminPageHeader(
    "Input Transaksi Penjualan Baru",
    "Validasi stok komponen bahan secara real-time & potong inventori otomatis dalam transaksi atomik"
  );

  useEffect(() => {
    orderService
      .getActiveProducts()
      .then((res) => {
        setProducts(res.products);
        if (res.products.length > 0) {
          setRows([{ product_id: String(res.products[0].id), qty_terjual: 1 }]);
        }
      })
      .catch(() => showError("Gagal memuat daftar produk aktif."));
  }, [showError]);

  const findProduct = (id: string) => products.find((p) => String(p.id) === String(id));

  const rowSubtotal = (row: SaleFormRow) => {
    const prod = findProduct(row.product_id);
    const qty = Math.max(0, Number(row.qty_terjual) || 0);
    return prod ? prod.harga_jual * qty : 0;
  };

  const grandTotal = rows.reduce((sum, r) => sum + rowSubtotal(r), 0);

  const stockImpact = useMemo(() => {
    const map: Record<
      number,
      {
        inventory_item_id: number;
        nama_item: string;
        satuan: string;
        stok_tersedia: number;
        needed: number;
      }
    > = {};

    rows.forEach((row) => {
      const prod = products.find((p) => String(p.id) === String(row.product_id));
      const qty = Math.max(0, Number(row.qty_terjual) || 0);
      if (!prod || qty <= 0) return;

      prod.compositions.forEach((comp) => {
        const inv = comp.inventory_item;
        if (!inv) return;
        const key = comp.inventory_item_id;
        if (!map[key]) {
          map[key] = {
            inventory_item_id: key,
            nama_item: inv.nama_item,
            satuan: inv.satuan,
            stok_tersedia: Number(inv.stok_tersedia),
            needed: 0,
          };
        }
        map[key].needed =
          Math.round((map[key].needed + Number(comp.jumlah_pakai) * qty) * 1000) / 1000;
      });
    });

    return Object.values(map).map((item) => ({
      ...item,
      shortage: item.needed > item.stok_tersedia,
    }));
  }, [products, rows]);

  const hasShortage = stockImpact.some((i) => i.shortage);

  const addRow = () => setRows((prev) => [...prev, { product_id: "", qty_terjual: 1 }]);
  const removeRow = (idx: number) => {
    if (rows.length > 1) setRows((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (hasShortage || submitting) return;
    setSubmitting(true);
    try {
      const res = await orderService.createSale({
        tanggal_transaksi: tanggalTransaksi,
        metode_pembayaran: metodePembayaran,
        catatan: catatan || undefined,
        items: rows.map((r) => ({
          product_id: Number(r.product_id),
          qty_terjual: Number(r.qty_terjual),
        })),
      });
      await refreshAuth();
      showSuccess(res.message, true);
      router.push(`/sales/${res.sale.id}`);
    } catch (err) {
      if (err instanceof ApiError) showError(err.message, err.allMessages());
      else showError("Gagal menyimpan transaksi penjualan.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left Column: Sale Header & Line Items */}
      <div className="xl:col-span-8 space-y-6">
        <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-neutral-200">
            <h2 className="text-sm font-semibold text-neutral-950">Informasi Transaksi</h2>
          </div>
          <div className="p-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="tanggal_transaksi"
                className="block text-sm font-medium text-neutral-800 mb-1.5"
              >
                Tanggal Transaksi
              </label>
              <input
                id="tanggal_transaksi"
                type="date"
                required
                value={tanggalTransaksi}
                onChange={(e) => setTanggalTransaksi(e.target.value)}
                className="block w-full rounded-lg border-neutral-300 text-sm tabular-nums focus:border-neutral-900 focus:ring-neutral-900"
              />
            </div>
            <div>
              <label
                htmlFor="metode_pembayaran"
                className="block text-sm font-medium text-neutral-800 mb-1.5"
              >
                Metode Pembayaran
              </label>
              <select
                id="metode_pembayaran"
                required
                value={metodePembayaran}
                onChange={(e) => setMetodePembayaran(e.target.value as PaymentMethod)}
                className="block w-full rounded-lg border-neutral-300 text-sm focus:border-neutral-900 focus:ring-neutral-900"
              >
                <option value="Tunai">Tunai</option>
                <option value="QRIS">QRIS</option>
                <option value="Transfer">Transfer</option>
              </select>
            </div>
            <div>
              <label htmlFor="catatan" className="block text-sm font-medium text-neutral-800 mb-1.5">
                Catatan (Opsional)
              </label>
              <input
                id="catatan"
                type="text"
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                placeholder="Contoh: Pesanan besek acara"
                className="block w-full rounded-lg border-neutral-300 text-sm focus:border-neutral-900 focus:ring-neutral-900"
              />
            </div>
          </div>
        </div>

        {/* Dynamic Product Lines */}
        <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-neutral-950">Item Produk Terjual</h2>
              <p className="text-xs text-neutral-500 mt-0.5">
                Tambahkan satu atau beberapa produk dalam satu invoice
              </p>
            </div>
            <button
              type="button"
              onClick={addRow}
              className="px-3 py-1.5 rounded-lg border border-neutral-300 bg-neutral-50 hover:bg-neutral-100 text-neutral-900 text-xs font-semibold transition-colors"
            >
              + Tambah Produk
            </button>
          </div>

          <div className="p-6 space-y-3">
            {rows.map((row, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center p-3.5 rounded-xl bg-neutral-50 border border-neutral-200"
              >
                <div className="sm:col-span-6">
                  <label
                    htmlFor={`sale-product-${idx}`}
                    className="block text-[11px] font-medium text-neutral-500 mb-1"
                  >
                    Produk
                  </label>
                  <select
                    id={`sale-product-${idx}`}
                    value={row.product_id}
                    onChange={(e) => {
                      const next = [...rows];
                      next[idx] = { ...next[idx], product_id: e.target.value };
                      setRows(next);
                    }}
                    required
                    className="block w-full rounded-lg border-neutral-300 bg-white text-sm focus:border-neutral-900 focus:ring-neutral-900"
                  >
                    <option value="">-- Pilih Produk --</option>
                    {products.map((prod) => (
                      <option key={prod.id} value={String(prod.id)}>
                        {`${prod.nama_produk} — Rp ${formatRupiahNumber(prod.harga_jual)}`}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label
                    htmlFor={`sale-qty-${idx}`}
                    className="block text-[11px] font-medium text-neutral-500 mb-1"
                  >
                    Qty
                  </label>
                  <input
                    id={`sale-qty-${idx}`}
                    type="number"
                    min="1"
                    step="1"
                    required
                    value={row.qty_terjual}
                    onChange={(e) => {
                      const next = [...rows];
                      next[idx] = { ...next[idx], qty_terjual: Number(e.target.value) };
                      setRows(next);
                    }}
                    className="block w-full rounded-lg border-neutral-300 bg-white text-sm tabular-nums focus:border-neutral-900 focus:ring-neutral-900"
                  />
                </div>
                <div className="sm:col-span-3 text-left sm:text-right">
                  <div className="text-[11px] font-medium text-neutral-500 mb-1">Subtotal</div>
                  <div className="text-sm font-semibold text-neutral-950 tabular-nums">
                    Rp {formatRupiahNumber(rowSubtotal(row))}
                  </div>
                </div>
                <div className="sm:col-span-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => removeRow(idx)}
                    disabled={rows.length === 1}
                    aria-label="Hapus baris"
                    className="p-1.5 rounded-lg text-red-700 hover:bg-red-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  >
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Column: Grand Total & Real-Time Stock Deduction Preview */}
      <div className="xl:col-span-4 space-y-4">
        <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-neutral-200">
            <h2 className="text-sm font-semibold text-neutral-950">Ringkasan Pembayaran</h2>
          </div>
          <div className="p-5 space-y-4">
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-neutral-600">Total Pemasukan</span>
              <span className="text-2xl font-bold text-neutral-950 tabular-nums">
                Rp {formatRupiahNumber(grandTotal)}
              </span>
            </div>

            <div className="border-t border-neutral-200 pt-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                  Estimasi Pemotongan Stok
                </h3>
                {hasShortage && (
                  <span className="text-[11px] font-semibold text-red-700">Stok tidak cukup</span>
                )}
              </div>

              <div className="space-y-2">
                {stockImpact.map((impact) => (
                  <div
                    key={impact.inventory_item_id}
                    className={`flex items-center justify-between text-xs p-2.5 rounded-lg border ${
                      impact.shortage
                        ? "bg-red-50 border-red-200 text-red-800"
                        : "bg-neutral-50 border-neutral-200 text-neutral-700"
                    }`}
                  >
                    <div className="min-w-0 pr-2">
                      <div className="font-medium truncate">{impact.nama_item}</div>
                      <div className="text-[11px] opacity-75 tabular-nums">
                        Tersedia: {formatStockValue(impact.stok_tersedia, impact.satuan)}{" "}
                        {impact.satuan}
                      </div>
                    </div>
                    <div className="text-right tabular-nums shrink-0">
                      <div
                        className={`font-semibold ${
                          impact.shortage ? "text-red-700" : "text-neutral-950"
                        }`}
                      >
                        -{formatStockValue(impact.needed, impact.satuan)} {impact.satuan}
                      </div>
                      <div className="text-[11px]">
                        {impact.shortage
                          ? "Kurang!"
                          : `Sisa: ${formatStockValue(
                              impact.stok_tersedia - impact.needed,
                              impact.satuan
                            )}`}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2 space-y-2">
              <button
                type="submit"
                disabled={hasShortage || submitting}
                className="w-full px-4 py-2.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 disabled:bg-neutral-300 disabled:cursor-not-allowed text-white text-sm font-semibold transition-colors"
              >
                {submitting ? "Menyimpan..." : "Simpan Transaksi & Potong Stok"}
              </button>
              <Link
                href="/sales"
                className="block w-full text-center px-4 py-2 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-700 text-sm font-medium transition-colors"
              >
                Batal
              </Link>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
