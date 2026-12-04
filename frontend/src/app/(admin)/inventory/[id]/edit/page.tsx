"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { reportService } from "@/services/reportService";
import { ApiError } from "@/services/apiClient";
import { useAdminPageHeader, useAdminShell } from "@/components/admin/AdminShellContext";

export default function InventoryEditPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { showSuccess, showError, refreshAuth } = useAdminShell();

  const [loading, setLoading] = useState(true);
  const [kodeItem, setKodeItem] = useState("");
  const [namaItem, setNamaItem] = useState("");
  const [kategori, setKategori] = useState("tusukan");
  const [satuan, setSatuan] = useState("tusuk");
  const [stokTersedia, setStokTersedia] = useState("0");
  const [batasMinimum, setBatasMinimum] = useState("0");
  const [hargaModal, setHargaModal] = useState("0");
  const [submitting, setSubmitting] = useState(false);

  useAdminPageHeader(
    `Edit Item Stok${namaItem ? ` — ${namaItem}` : ""}`,
    "Perbarui spesifikasi, batas minimum peringatan, atau koreksi stok fisik"
  );

  useEffect(() => {
    reportService
      .getInventoryItem(params.id)
      .then(({ item }) => {
        setKodeItem(item.kode_item);
        setNamaItem(item.nama_item);
        setKategori(item.kategori);
        setSatuan(item.satuan);
        setStokTersedia(String(item.stok_tersedia));
        setBatasMinimum(String(item.batas_minimum));
        setHargaModal(String(item.harga_modal_per_satuan));
      })
      .catch(() => showError("Item inventori tidak ditemukan."))
      .finally(() => setLoading(false));
  }, [params.id, showError]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await reportService.updateInventoryItem(params.id, {
        kode_item: kodeItem,
        nama_item: namaItem,
        kategori,
        satuan,
        stok_tersedia: Number(stokTersedia),
        batas_minimum: Number(batasMinimum),
        harga_modal_per_satuan: Number(hargaModal),
      });
      await refreshAuth();
      showSuccess(res.message, true);
      router.push("/inventory");
    } catch (err) {
      if (err instanceof ApiError) {
        showError(err.message, err.allMessages());
      } else {
        showError("Gagal memperbarui item stok.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-2xl bg-white border border-neutral-200 rounded-xl p-8 text-center text-sm text-neutral-500">
        Memuat detail item inventori...
      </div>
    );
  }

  return (
    <div className="max-w-2xl bg-white border border-neutral-200 rounded-xl overflow-hidden">
      <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-neutral-950">Form Perubahan Item</h2>
        <span className="text-xs font-mono text-neutral-500">{kodeItem}</span>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="kode_item" className="block text-sm font-medium text-neutral-800 mb-1.5">
              Kode Item
            </label>
            <input
              id="kode_item"
              type="text"
              required
              value={kodeItem}
              onChange={(e) => setKodeItem(e.target.value)}
              className="block w-full rounded-lg border-neutral-300 text-sm uppercase font-mono"
            />
          </div>

          <div>
            <label htmlFor="nama_item" className="block text-sm font-medium text-neutral-800 mb-1.5">
              Nama Item
            </label>
            <input
              id="nama_item"
              type="text"
              required
              value={namaItem}
              onChange={(e) => setNamaItem(e.target.value)}
              className="block w-full rounded-lg border-neutral-300 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="kategori" className="block text-sm font-medium text-neutral-800 mb-1.5">
              Kategori
            </label>
            <select
              id="kategori"
              required
              value={kategori}
              onChange={(e) => setKategori(e.target.value)}
              className="block w-full rounded-lg border-neutral-300 text-sm"
            >
              <option value="tusukan">Tusukan</option>
              <option value="bumbu">Bumbu</option>
              <option value="kemasan">Kemasan</option>
            </select>
          </div>

          <div>
            <label htmlFor="satuan" className="block text-sm font-medium text-neutral-800 mb-1.5">
              Satuan Ukur
            </label>
            <select
              id="satuan"
              required
              value={satuan}
              onChange={(e) => setSatuan(e.target.value)}
              className="block w-full rounded-lg border-neutral-300 text-sm"
            >
              <option value="tusuk">tusuk</option>
              <option value="kg">kg</option>
              <option value="pcs">pcs</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label
              htmlFor="stok_tersedia"
              className="block text-sm font-medium text-neutral-800 mb-1.5"
            >
              Stok Tersedia
            </label>
            <input
              id="stok_tersedia"
              type="number"
              step="0.001"
              min="0"
              required
              value={stokTersedia}
              onChange={(e) => setStokTersedia(e.target.value)}
              className="block w-full rounded-lg border-neutral-300 text-sm tabular-nums"
            />
            <p className="mt-1 text-[11px] text-neutral-400">
              Selisih otomatis dicatat di kartu stok.
            </p>
          </div>

          <div>
            <label
              htmlFor="batas_minimum"
              className="block text-sm font-medium text-neutral-800 mb-1.5"
            >
              Batas Minimum
            </label>
            <input
              id="batas_minimum"
              type="number"
              step="0.001"
              min="0"
              required
              value={batasMinimum}
              onChange={(e) => setBatasMinimum(e.target.value)}
              className="block w-full rounded-lg border-neutral-300 text-sm tabular-nums"
            />
          </div>

          <div>
            <label
              htmlFor="harga_modal_per_satuan"
              className="block text-sm font-medium text-neutral-800 mb-1.5"
            >
              Harga Modal / Satuan (Rp)
            </label>
            <input
              id="harga_modal_per_satuan"
              type="number"
              min="0"
              required
              value={hargaModal}
              onChange={(e) => setHargaModal(e.target.value)}
              className="block w-full rounded-lg border-neutral-300 text-sm tabular-nums"
            />
          </div>
        </div>

        <div className="pt-3 border-t border-neutral-200 flex items-center justify-end gap-2.5">
          <Link
            href="/inventory"
            className="px-4 py-2 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-700 text-sm font-medium"
          >
            Batal
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 disabled:opacity-50 text-white text-sm font-medium"
          >
            {submitting ? "Menyimpan..." : "Simpan Perubahan"}
          </button>
        </div>
      </form>
    </div>
  );
}
