"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { reportService } from "@/services/reportService";
import { ApiError } from "@/services/apiClient";
import type { InventoryItem } from "@/types/product";
import { formatRupiahNumber } from "@/components/ui/Table";
import { useAdminPageHeader, useAdminShell } from "@/components/admin/AdminShellContext";

interface BomRow {
  inventory_item_id: string;
  jumlah_pakai: string;
}

export default function ProductEditPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { showSuccess, showError } = useAdminShell();

  const [loading, setLoading] = useState(true);
  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([]);
  const [namaProduk, setNamaProduk] = useState("");
  const [kategori, setKategori] = useState("Paket Sate");
  const [hargaJual, setHargaJual] = useState("0");
  const [isActive, setIsActive] = useState(true);
  const [rows, setRows] = useState<BomRow[]>([{ inventory_item_id: "", jumlah_pakai: "1" }]);
  const [submitting, setSubmitting] = useState(false);

  useAdminPageHeader(
    `Edit Produk${namaProduk ? ` — ${namaProduk}` : ""}`,
    "Ubah detail produk, status aktif, atau takaran komposisi bahan pemotong stok"
  );

  useEffect(() => {
    Promise.all([reportService.getAllInventory(), reportService.getProduct(params.id)])
      .then(([invRes, prodRes]) => {
        setInventoryItems(invRes.items);
        const p = prodRes.product;
        setNamaProduk(p.nama_produk);
        setKategori(p.kategori);
        setHargaJual(String(p.harga_jual));
        setIsActive(p.is_active);
        if (p.compositions.length > 0) {
          setRows(
            p.compositions.map((c) => ({
              inventory_item_id: String(c.inventory_item_id),
              jumlah_pakai: String(c.jumlah_pakai),
            }))
          );
        } else if (invRes.items.length > 0) {
          setRows([{ inventory_item_id: String(invRes.items[0].id), jumlah_pakai: "1" }]);
        }
      })
      .catch(() => showError("Data produk tidak ditemukan."))
      .finally(() => setLoading(false));
  }, [params.id, showError]);

  const findItem = (id: string) => inventoryItems.find((i) => String(i.id) === String(id));
  const unitFor = (id: string) => findItem(id)?.satuan || "";

  const estimatedHpp = rows.reduce((sum, r) => {
    const item = findItem(r.inventory_item_id);
    const qty = parseFloat(r.jumlah_pakai) || 0;
    return sum + (item ? item.harga_modal_per_satuan * qty : 0);
  }, 0);

  const estimatedMargin = (Number(hargaJual) || 0) - estimatedHpp;

  const addRow = () => setRows((prev) => [...prev, { inventory_item_id: "", jumlah_pakai: "" }]);
  const removeRow = (idx: number) => {
    if (rows.length > 1) setRows((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await reportService.updateProduct(params.id, {
        nama_produk: namaProduk,
        kategori,
        harga_jual: Number(hargaJual),
        is_active: isActive,
        compositions: rows.map((r) => ({
          inventory_item_id: Number(r.inventory_item_id),
          jumlah_pakai: Number(r.jumlah_pakai),
        })),
      });
      showSuccess(res.message, true);
      router.push("/products");
    } catch (err) {
      if (err instanceof ApiError) showError(err.message, err.allMessages());
      else showError("Gagal memperbarui produk.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl bg-white border border-neutral-200 rounded-xl p-8 text-center text-sm text-neutral-500">
        Memuat detail produk &amp; resep...
      </div>
    );
  }

  return (
    <div className="max-w-3xl bg-white border border-neutral-200 rounded-xl overflow-hidden">
      <div className="px-6 py-4 border-b border-neutral-200">
        <h2 className="text-sm font-semibold text-neutral-950">
          Perbarui Produk &amp; Bill of Materials (BOM)
        </h2>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
          <div className="sm:col-span-6">
            <label htmlFor="nama_produk" className="block text-sm font-medium text-neutral-800 mb-1.5">
              Nama Produk / Menu
            </label>
            <input
              id="nama_produk"
              type="text"
              required
              value={namaProduk}
              onChange={(e) => setNamaProduk(e.target.value)}
              className="block w-full rounded-lg border-neutral-300 text-sm focus:border-neutral-900 focus:ring-neutral-900"
            />
          </div>

          <div className="sm:col-span-3">
            <label htmlFor="kategori" className="block text-sm font-medium text-neutral-800 mb-1.5">
              Kategori
            </label>
            <select
              id="kategori"
              required
              value={kategori}
              onChange={(e) => setKategori(e.target.value)}
              className="block w-full rounded-lg border-neutral-300 text-sm focus:border-neutral-900 focus:ring-neutral-900"
            >
              <option value="Paket Sate">Paket Sate</option>
              <option value="Satuan">Satuan</option>
              <option value="Pelengkap">Pelengkap</option>
            </select>
          </div>

          <div className="sm:col-span-3">
            <label htmlFor="harga_jual" className="block text-sm font-medium text-neutral-800 mb-1.5">
              Harga Jual (Rp)
            </label>
            <input
              id="harga_jual"
              type="number"
              min="0"
              required
              value={hargaJual}
              onChange={(e) => setHargaJual(e.target.value)}
              className="block w-full rounded-lg border-neutral-300 text-sm tabular-nums focus:border-neutral-900 focus:ring-neutral-900"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <input
            id="is_active"
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="rounded border-neutral-300 text-neutral-900 focus:ring-neutral-900"
          />
          <label htmlFor="is_active" className="text-sm text-neutral-700">
            Produk aktif dan tersedia pada form transaksi penjualan
          </label>
        </div>

        <div className="border-t border-neutral-200 pt-5 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-neutral-950">
                Komposisi Bahan Pemotong Stok
              </h3>
              <p className="text-xs text-neutral-500">
                Takaran bahan yang dipotong per 1 unit penjualan produk ini.
              </p>
            </div>
            <button
              type="button"
              onClick={addRow}
              className="px-3 py-1.5 rounded-lg border border-neutral-300 bg-neutral-50 hover:bg-neutral-100 text-neutral-900 text-xs font-semibold transition-colors"
            >
              + Tambah Bahan
            </button>
          </div>

          <div className="space-y-2.5">
            {rows.map((row, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center p-3 rounded-lg bg-neutral-50 border border-neutral-200"
              >
                <div className="sm:col-span-7">
                  <label htmlFor={`comp-item-${idx}`} className="sr-only">
                    Item Bahan
                  </label>
                  <select
                    id={`comp-item-${idx}`}
                    value={row.inventory_item_id}
                    onChange={(e) => {
                      const next = [...rows];
                      next[idx] = { ...next[idx], inventory_item_id: e.target.value };
                      setRows(next);
                    }}
                    required
                    className="block w-full rounded-lg border-neutral-300 bg-white text-sm focus:border-neutral-900 focus:ring-neutral-900"
                  >
                    <option value="">-- Pilih Bahan Inventori --</option>
                    {inventoryItems.map((inv) => (
                      <option key={inv.id} value={String(inv.id)}>
                        {`${inv.nama_item} (${inv.kode_item}) [${
                          inv.kategori === "kemasan"
                            ? "Kemasan"
                            : `Resep Sate / ${inv.kategori.toUpperCase()}`
                        }] — ${inv.satuan}`}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-3">
                  <label htmlFor={`comp-qty-${idx}`} className="sr-only">
                    Jumlah Pakai
                  </label>
                  <div className="relative">
                    <input
                      id={`comp-qty-${idx}`}
                      type="number"
                      step="0.001"
                      min="0.001"
                      required
                      value={row.jumlah_pakai}
                      onChange={(e) => {
                        const next = [...rows];
                        next[idx] = { ...next[idx], jumlah_pakai: e.target.value };
                        setRows(next);
                      }}
                      className="block w-full rounded-lg border-neutral-300 bg-white text-sm !pr-12 tabular-nums focus:border-neutral-900 focus:ring-neutral-900"
                    />
                    <span className="absolute inset-y-0 right-3 flex items-center text-xs text-neutral-400 pointer-events-none">
                      {unitFor(row.inventory_item_id)}
                    </span>
                  </div>
                </div>
                <div className="sm:col-span-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => removeRow(idx)}
                    disabled={rows.length === 1}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    Hapus
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-lg bg-neutral-950 border border-neutral-200 text-white px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-neutral-300">Estimasi HPP Komposisi per Unit:</span>
            <div className="flex items-center gap-4 tabular-nums">
              <span className="font-semibold text-white">Rp {formatRupiahNumber(estimatedHpp)}</span>
              <span className="text-neutral-500">|</span>
              <span
                className={
                  estimatedMargin >= 0
                    ? "text-emerald-400 font-semibold"
                    : "text-red-400 font-semibold"
                }
              >
                Est. Margin: Rp {formatRupiahNumber(estimatedMargin)}
              </span>
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-neutral-200 flex items-center justify-end gap-2.5">
          <Link
            href="/products"
            className="px-4 py-2 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-700 text-sm font-medium transition-colors"
          >
            Batal
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 disabled:opacity-50 text-white text-sm font-semibold transition-colors"
          >
            {submitting ? "Menyimpan..." : "Simpan Perubahan"}
          </button>
        </div>
      </form>
    </div>
  );
}
