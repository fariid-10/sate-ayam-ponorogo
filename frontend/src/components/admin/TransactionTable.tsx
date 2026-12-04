"use client";

import Link from "next/link";
import type { InventoryItem } from "@/types/product";
import type { DashboardData } from "@/types/order";
import {
  TableWrapper,
  formatDateShort,
  formatRupiahNumber,
  formatStockValue,
} from "@/components/ui/Table";

interface TransactionTableProps {
  allInventorySnapshot: InventoryItem[];
  recentSales: DashboardData["recentSales"];
}

export default function TransactionTable({
  allInventorySnapshot,
  recentSales,
}: TransactionTableProps) {
  return (
    <section className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      {/* Stock Status Table */}
      <div className="xl:col-span-6 bg-white border border-neutral-200 rounded-xl overflow-hidden flex flex-col">
        <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between gap-3">
          <div>
            <h2 id="stock-snapshot-heading" className="text-sm font-semibold text-neutral-950">
              Posisi Stok Bahan &amp; Tusukan
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Monitoring ketersediaan fisik dan batas minimum
            </p>
          </div>
          <Link
            href="/inventory"
            className="text-xs font-medium text-neutral-700 hover:text-neutral-950 underline-offset-4 hover:underline"
          >
            Kelola Stok &rarr;
          </Link>
        </div>
        <TableWrapper labelledBy="stock-snapshot-heading" className="flex-1">
          <table className="data-table responsive-stack text-sm">
            <thead className="bg-neutral-50 text-xs font-semibold uppercase tracking-wider text-neutral-500 border-b border-neutral-200">
              <tr>
                <th scope="col" className="px-5 py-3 text-left border-b border-neutral-200">
                  Item
                </th>
                <th scope="col" className="px-4 py-3 text-right border-b border-neutral-200">
                  Stok Tersedia
                </th>
                <th scope="col" className="px-4 py-3 text-right border-b border-neutral-200">
                  Min.
                </th>
                <th scope="col" className="px-5 py-3 text-right border-b border-neutral-200">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {allInventorySnapshot.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-5 py-8 text-center text-neutral-500 text-sm">
                    <div>Belum ada data stok bahan baku.</div>
                    <Link
                      href="/inventory/create"
                      className="inline-block mt-2.5 px-3 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-medium"
                    >
                      + Tambah Bahan Pertama
                    </Link>
                  </td>
                </tr>
              ) : (
                allInventorySnapshot.map((item) => {
                  const low = item.is_low_stock;
                  const kategoriCap =
                    item.kategori.charAt(0).toUpperCase() + item.kategori.slice(1);
                  return (
                    <tr key={item.id} className="hover:bg-neutral-50/80">
                      <th scope="row" className="px-5 py-3">
                        <div className="font-medium text-neutral-950">{item.nama_item}</div>
                        <div className="text-xs text-neutral-400 font-mono">
                          {item.kode_item} &middot; {kategoriCap}
                        </div>
                      </th>
                      <td
                        data-label="Stok Tersedia"
                        className={`px-4 py-3 text-right tabular-nums font-semibold ${
                          low ? "text-red-700" : "text-neutral-950"
                        }`}
                      >
                        {item.formatted_stok || formatStockValue(item.stok_tersedia, item.satuan)}{" "}
                        <span className="text-xs font-normal text-neutral-500">{item.satuan}</span>
                      </td>
                      <td
                        data-label="Minimum"
                        className="px-4 py-3 text-right tabular-nums text-neutral-500"
                      >
                        {item.formatted_minimum || formatStockValue(item.batas_minimum, item.satuan)}
                      </td>
                      <td data-label="Status" className="px-5 py-3 text-right">
                        {low ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-red-50 text-red-700 border border-red-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-red-600" />
                            Menipis
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                            Aman
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </TableWrapper>
      </div>

      {/* Recent Sales Table */}
      <div className="xl:col-span-6 bg-white border border-neutral-200 rounded-xl overflow-hidden flex flex-col">
        <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between gap-3">
          <div>
            <h2 id="recent-sales-heading" className="text-sm font-semibold text-neutral-950">
              Transaksi Penjualan Terbaru
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              6 transaksi terakhir yang tercatat di sistem
            </p>
          </div>
          <Link
            href="/sales"
            className="text-xs font-medium text-neutral-700 hover:text-neutral-950 underline-offset-4 hover:underline"
          >
            Lihat Semua &rarr;
          </Link>
        </div>
        <TableWrapper labelledBy="recent-sales-heading" className="flex-1">
          <table className="data-table responsive-stack text-sm">
            <thead className="bg-neutral-50 text-xs font-semibold uppercase tracking-wider text-neutral-500 border-b border-neutral-200">
              <tr>
                <th scope="col" className="px-5 py-3 text-left border-b border-neutral-200">
                  Invoice
                </th>
                <th scope="col" className="px-4 py-3 text-left border-b border-neutral-200">
                  Tanggal
                </th>
                <th scope="col" className="px-4 py-3 text-left border-b border-neutral-200">
                  Metode
                </th>
                <th scope="col" className="px-5 py-3 text-right border-b border-neutral-200">
                  Total
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {recentSales.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-5 py-8 text-center text-neutral-500 text-sm">
                    <div>Belum ada transaksi penjualan tercatat.</div>
                    <Link
                      href="/sales/create"
                      className="inline-block mt-2.5 px-3 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-medium"
                    >
                      + Catat Penjualan Pertama
                    </Link>
                  </td>
                </tr>
              ) : (
                recentSales.map((sale) => (
                  <tr key={sale.id} className="hover:bg-neutral-50/80">
                    <th scope="row" className="px-5 py-3">
                      <Link
                        href={`/sales/${sale.id}`}
                        className="font-mono text-xs font-semibold text-neutral-900 hover:underline"
                      >
                        {sale.nomor_invoice}
                      </Link>
                      <div className="text-xs text-neutral-400">{sale.total_qty} item terjual</div>
                    </th>
                    <td data-label="Tanggal" className="px-4 py-3 text-neutral-600 tabular-nums">
                      {formatDateShort(sale.tanggal_transaksi)}
                    </td>
                    <td data-label="Metode" className="px-4 py-3">
                      <span className="inline-flex px-2 py-0.5 rounded-md text-xs font-medium bg-neutral-100 text-neutral-700 border border-neutral-200">
                        {sale.metode_pembayaran}
                      </span>
                    </td>
                    <td
                      data-label="Total"
                      className="px-5 py-3 text-right font-semibold text-neutral-950 tabular-nums"
                    >
                      Rp {formatRupiahNumber(sale.total_pemasukan)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </TableWrapper>
      </div>
    </section>
  );
}
