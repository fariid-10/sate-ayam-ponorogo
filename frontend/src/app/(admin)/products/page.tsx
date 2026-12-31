"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { reportService } from "@/services/reportService";
import { ApiError } from "@/services/apiClient";
import type { Product } from "@/types/product";
import type { PaginatedResponse } from "@/types/tenant";
import {
  PaginationBar,
  TableWrapper,
  formatRupiahNumber,
  formatStockValue,
} from "@/components/ui/Table";
import { useAdminPageHeader, useAdminShell } from "@/components/admin/AdminShellContext";

export default function ProductsIndexPage() {
  const { showSuccess, showError, requestDelete } = useAdminShell();

  const [search, setSearch] = useState("");
  const [kategori, setKategori] = useState("");
  const [applied, setApplied] = useState({ search: "", kategori: "", page: 1 });
  const [products, setProducts] = useState<PaginatedResponse<Product> | null>(null);
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  const headerActions = useMemo(
    () => (
      <Link
        href="/products/create"
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-white text-xs sm:text-sm font-medium transition-colors"
      >
        + Produk Baru
      </Link>
    ),
    []
  );

  useAdminPageHeader(
    "Produk & Komposisi Pemotong Stok",
    "Kelola daftar menu jual beserta resep Bill of Materials (BOM) untuk pemotongan stok otomatis",
    headerActions
  );

  const fetchProducts = useCallback(async () => {
    try {
      const params: Record<string, string> = { page: String(applied.page) };
      if (applied.search) params.search = applied.search;
      if (applied.kategori) params.kategori = applied.kategori;

      const res = await reportService.getProducts(params);
      setProducts(res.products);
    } catch (err) {
      if (err instanceof ApiError) showError(err.message);
      else showError("Gagal memuat daftar produk.");
    } finally {
      setLoading(false);
    }
  }, [applied, showError]);

  useEffect(() => {
    let active = true;
    const params: Record<string, string> = { page: String(applied.page) };
    if (applied.search) params.search = applied.search;
    if (applied.kategori) params.kategori = applied.kategori;

    reportService
      .getProducts(params)
      .then((res) => {
        if (active) setProducts(res.products);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiError) showError(err.message);
        else showError("Gagal memuat daftar produk.");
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
    setApplied({ search, kategori, page: 1 });
  };

  const handleReset = () => {
    setSearch("");
    setKategori("");
    setApplied({ search: "", kategori: "", page: 1 });
  };

  const hasFilter = Boolean(applied.search || applied.kategori);

  const handleToggleActive = async (product: Product) => {
    setTogglingId(product.id);
    try {
      const res = await reportService.toggleProductActive(product.id);
      showSuccess(res.message);
      await fetchProducts();
    } catch (err) {
      if (err instanceof ApiError) showError(err.message);
      else showError("Gagal mengubah status produk.");
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <>
      <section className="bg-white border border-neutral-200 rounded-xl p-4">
        <form onSubmit={handleFilter} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-6">
            <label htmlFor="search" className="block text-xs font-medium text-neutral-600 mb-1">
              Cari Nama Produk
            </label>
            <input
              id="search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Contoh: Paket Sate Campur..."
              className="block w-full rounded-lg border-neutral-300 text-sm focus:border-neutral-900 focus:ring-neutral-900"
            />
          </div>
          <div className="sm:col-span-4">
            <label htmlFor="kategori" className="block text-xs font-medium text-neutral-600 mb-1">
              Kategori Produk
            </label>
            <select
              id="kategori"
              value={kategori}
              onChange={(e) => setKategori(e.target.value)}
              className="block w-full rounded-lg border-neutral-300 text-sm focus:border-neutral-900 focus:ring-neutral-900"
            >
              <option value="">Semua Kategori</option>
              <option value="Paket Sate">Paket Sate</option>
              <option value="Satuan">Satuan</option>
              <option value="Pelengkap">Pelengkap</option>
            </select>
          </div>
          <div className="sm:col-span-2 flex gap-2">
            <button
              type="submit"
              className="flex-1 px-3 py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-white text-sm font-medium transition-colors"
            >
              Filter
            </button>
            {hasFilter && (
              <button
                type="button"
                onClick={handleReset}
                className="px-3 py-2 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-700 text-sm font-medium transition-colors"
              >
                Reset
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between">
          <h2 id="products-table-heading" className="text-sm font-semibold text-neutral-950">
            Daftar Produk &amp; Resep Pemotong Stok
          </h2>
          <span className="text-xs text-neutral-500 tabular-nums">
            {products?.total ?? 0} produk
          </span>
        </div>

        <TableWrapper labelledBy="products-table-heading">
          <table className="data-table responsive-stack text-sm">
            <thead className="bg-neutral-50 text-xs font-semibold uppercase tracking-wider text-neutral-500">
              <tr>
                <th scope="col" className="px-5 py-3 text-left border-b border-neutral-200">
                  Nama Produk
                </th>
                <th scope="col" className="px-4 py-3 text-left border-b border-neutral-200">
                  Kategori
                </th>
                <th scope="col" className="px-4 py-3 text-left border-b border-neutral-200">
                  Komposisi Resep (BOM)
                </th>
                <th scope="col" className="px-4 py-3 text-right border-b border-neutral-200">
                  Est. Modal (HPP)
                </th>
                <th scope="col" className="px-4 py-3 text-right border-b border-neutral-200">
                  Harga Jual
                </th>
                <th scope="col" className="px-4 py-3 text-center border-b border-neutral-200">
                  Status
                </th>
                <th scope="col" className="px-5 py-3 text-right border-b border-neutral-200">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {loading && !products ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-neutral-500">
                    Memuat daftar produk...
                  </td>
                </tr>
              ) : !products || products.data.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center">
                    <p className="text-sm font-medium text-neutral-900">
                      Belum ada produk atau paket menu terdaftar
                    </p>
                    <p className="text-xs text-neutral-500 mt-1 mb-4">
                      Tambahkan produk dan atur takaran bahan baku agar kasir dan laporan HPP siap digunakan.
                    </p>
                    <Link
                      href="/products/create"
                      className="inline-flex items-center px-3.5 py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-medium transition-colors"
                    >
                      + Tambah Produk Pertama
                    </Link>
                  </td>
                </tr>
              ) : (
                products.data.map((product) => {
                  const estModal = product.compositions.reduce((sum, comp) => {
                    return (
                      sum +
                      Number(comp.jumlah_pakai) *
                        Number(comp.inventory_item?.harga_modal_per_satuan ?? 0)
                    );
                  }, 0);
                  const estMargin = product.harga_jual - estModal;
                  const marginPct =
                    product.harga_jual > 0
                      ? Math.round((estMargin / product.harga_jual) * 1000) / 10
                      : 0;
                  const isLowMargin = estMargin < 0 || marginPct < 20;

                  return (
                    <tr key={product.id} className="hover:bg-neutral-50/70">
                      <th scope="row" className="px-5 py-3.5">
                        <div className="font-medium text-neutral-950">{product.nama_produk}</div>
                        <div className="text-xs text-neutral-400 tabular-nums">
                          {product.compositions.length} komponen bahan
                        </div>
                      </th>
                      <td data-label="Kategori" className="px-4 py-3.5">
                        <span className="inline-flex px-2 py-0.5 rounded-md text-xs font-medium bg-neutral-100 text-neutral-700 border border-neutral-200">
                          {product.kategori}
                        </span>
                      </td>
                      <td data-label="Komposisi Resep" className="px-4 py-3.5">
                        <div className="flex flex-wrap gap-1.5">
                          {product.compositions.map((comp, idx) => {
                            const inv = comp.inventory_item;
                            if (!inv) return null;
                            const qtyStr =
                              comp.formatted_jumlah_pakai ||
                              formatStockValue(comp.jumlah_pakai, inv.satuan);
                            if (inv.kategori === "kemasan") {
                              return (
                                <span
                                  key={idx}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-xs text-amber-800 tabular-nums"
                                >
                                  <span className="font-medium text-amber-700">Kemasan:</span>
                                  <span>{inv.nama_item}</span>
                                  <span className="font-semibold">
                                    {qtyStr} {inv.satuan}
                                  </span>
                                </span>
                              );
                            }
                            return (
                              <span
                                key={idx}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-neutral-50 border border-neutral-200 text-xs text-neutral-700 tabular-nums"
                              >
                                <span className="font-medium">{inv.nama_item}</span>
                                <span className="text-neutral-950 font-semibold">
                                  {qtyStr} {inv.satuan}
                                </span>
                              </span>
                            );
                          })}
                        </div>
                      </td>
                      <td
                        data-label="Est. Modal"
                        className="px-4 py-3.5 text-right tabular-nums text-neutral-600"
                      >
                        Rp {formatRupiahNumber(estModal)}
                      </td>
                      <td data-label="Harga Jual" className="px-4 py-3.5 text-right tabular-nums">
                        <div className="font-semibold text-neutral-950">
                          Rp {formatRupiahNumber(product.harga_jual)}
                        </div>
                        <div
                          className={`text-[11px] font-medium ${
                            estMargin < 0
                              ? "text-red-700"
                              : isLowMargin
                              ? "text-amber-700"
                              : "text-emerald-700"
                          }`}
                        >
                          Margin Rp {formatRupiahNumber(estMargin)} ({marginPct.toLocaleString("id-ID")}%)
                        </div>
                        {isLowMargin && (
                          <span className="mt-1 inline-flex px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-[10px] font-semibold text-amber-800">
                            {estMargin < 0 ? "Margin Negatif" : "Margin Tipis"}
                          </span>
                        )}
                      </td>
                      <td data-label="Status" className="px-4 py-3.5 text-center">
                        <button
                          type="button"
                          disabled={togglingId === product.id}
                          onClick={() => handleToggleActive(product)}
                          title="Klik untuk ubah status aktif/nonaktif produk"
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition-colors disabled:opacity-50 ${
                            product.is_active
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                              : "bg-neutral-100 text-neutral-600 border-neutral-200 hover:bg-neutral-200"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              product.is_active ? "bg-emerald-600" : "bg-neutral-400"
                            }`}
                          />
                          {product.is_active ? "Aktif" : "Nonaktif"}
                        </button>
                      </td>
                      <td data-label="Aksi" className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <Link
                            href={`/products/${product.id}/edit`}
                            className="px-2.5 py-1.5 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-800 text-xs font-medium transition-colors"
                          >
                            Edit Resep
                          </Link>
                          <button
                            type="button"
                            onClick={() =>
                              requestDelete({
                                message: `Hapus produk ${product.nama_produk} beserta seluruh komposisi resepnya?`,
                                onConfirm: async () => {
                                  try {
                                    const res = await reportService.deleteProduct(product.id);
                                    showSuccess(res.message);
                                    await fetchProducts();
                                  } catch (err) {
                                    if (err instanceof ApiError) showError(err.message);
                                    else showError("Gagal menghapus produk.");
                                  }
                                },
                              })
                            }
                            className="px-2.5 py-1.5 rounded-lg border border-red-200 bg-white hover:bg-red-50 text-red-700 text-xs font-medium transition-colors"
                          >
                            Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </TableWrapper>

        {products && (
          <PaginationBar
            currentPage={products.current_page}
            lastPage={products.last_page}
            total={products.total}
            perPage={products.per_page}
            onPageChange={(p) => setApplied((prev) => ({ ...prev, page: p }))}
          />
        )}
      </section>
    </>
  );
}
