"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { orderService } from "@/services/orderService";
import type { SaleRecord } from "@/types/order";
import { TableWrapper, formatDateShort, formatRupiahNumber } from "@/components/ui/Table";
import { useAdminPageHeader, useAdminShell } from "@/components/admin/AdminShellContext";

export default function SaleShowPage() {
  const params = useParams<{ id: string }>();
  const { showError } = useAdminShell();
  const [sale, setSale] = useState<SaleRecord | null>(null);
  const [loading, setLoading] = useState(true);

  const headerActions = useMemo(
    () => (
      <Link
        href="/sales"
        className="px-3 py-1.5 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-700 text-xs sm:text-sm font-medium transition-colors"
      >
        &larr; Kembali
      </Link>
    ),
    []
  );

  useAdminPageHeader(
    `Detail Transaksi ${sale?.nomor_invoice || ""}`,
    "Rincian produk terjual, metode pembayaran, dan bahan baku yang terpotong",
    headerActions
  );

  useEffect(() => {
    orderService
      .getSaleDetail(params.id)
      .then((res) => setSale(res.sale))
      .catch(() => showError("Detail invoice tidak ditemukan."))
      .finally(() => setLoading(false));
  }, [params.id, showError]);

  if (loading) {
    return (
      <div className="bg-white border border-neutral-200 rounded-xl p-8 text-center text-sm text-neutral-500">
        Memuat detail invoice...
      </div>
    );
  }

  if (!sale) return null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Invoice Detail */}
      <div className="lg:col-span-8 bg-white border border-neutral-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-neutral-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs text-neutral-500">Nomor Invoice</div>
            <div className="font-mono text-base font-semibold text-neutral-950">
              {sale.nomor_invoice}
            </div>
          </div>
          <span className="inline-flex px-2.5 py-1 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            Lunas &middot; {sale.metode_pembayaran}
          </span>
        </div>

        <TableWrapper ariaLabel="Rincian item terjual">
          <table className="data-table text-sm">
            <thead className="bg-neutral-50 text-xs font-semibold uppercase tracking-wider text-neutral-500">
              <tr>
                <th scope="col" className="px-6 py-3 text-left border-b border-neutral-200">
                  Produk
                </th>
                <th scope="col" className="px-4 py-3 text-right border-b border-neutral-200">
                  Harga Satuan
                </th>
                <th scope="col" className="px-4 py-3 text-right border-b border-neutral-200">
                  Qty
                </th>
                <th scope="col" className="px-6 py-3 text-right border-b border-neutral-200">
                  Subtotal
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {sale.items.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-sm text-neutral-500">
                    Transaksi paket / pelunasan catering — rincian pesanan tercatat pada metadata catatan transaksi di samping.
                  </td>
                </tr>
              ) : (
                sale.items.map((item) => (
                  <tr key={item.id}>
                    <th scope="row" className="px-6 py-3.5 text-neutral-950 font-medium">
                      {item.product?.nama_produk || "Produk terhapus"}
                    </th>
                    <td className="px-4 py-3.5 text-right tabular-nums text-neutral-600">
                      Rp {formatRupiahNumber(item.harga_satuan)}
                    </td>
                    <td className="px-4 py-3.5 text-right tabular-nums text-neutral-950 font-medium">
                      {formatRupiahNumber(item.qty_terjual)}
                    </td>
                    <td className="px-6 py-3.5 text-right tabular-nums font-semibold text-neutral-950">
                      Rp {formatRupiahNumber(item.subtotal)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            <tfoot className="bg-neutral-50 border-t border-neutral-200">
              <tr>
                <th
                  scope="row"
                  colSpan={3}
                  className="px-6 py-3.5 text-right text-sm font-semibold text-neutral-700"
                >
                  Total Pemasukan
                </th>
                <td className="px-6 py-3.5 text-right text-base font-bold text-emerald-700 tabular-nums">
                  Rp {formatRupiahNumber(sale.total_pemasukan)}
                </td>
              </tr>
            </tfoot>
          </table>
        </TableWrapper>
      </div>

      {/* Meta Info */}
      <div className="lg:col-span-4 space-y-4">
        <div className="bg-white border border-neutral-200 rounded-xl p-5 space-y-3 text-sm">
          <h2 className="font-semibold text-neutral-950">Metadata Transaksi</h2>
          <dl className="divide-y divide-neutral-100">
            <div className="py-2 flex justify-between gap-2">
              <dt className="text-neutral-500">Tanggal</dt>
              <dd className="font-medium text-neutral-950 tabular-nums">
                {formatDateShort(sale.tanggal_transaksi)}
              </dd>
            </div>
            <div className="py-2 flex justify-between gap-2">
              <dt className="text-neutral-500">Metode Bayar</dt>
              <dd className="font-medium text-neutral-950">{sale.metode_pembayaran}</dd>
            </div>
            <div className="py-2 flex justify-between gap-2">
              <dt className="text-neutral-500">Dicatat Oleh</dt>
              <dd className="font-medium text-neutral-950">{sale.user?.name || "-"}</dd>
            </div>
            <div className="py-2 flex justify-between gap-2">
              <dt className="text-neutral-500">Catatan</dt>
              <dd className="text-neutral-700 text-right">{sale.catatan || "-"}</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}
