"use client";

import { formatDateTime, formatRupiahNumber } from "@/components/ui/Table";

export interface ThermalReceiptData {
  nomorInvoice: string;
  tanggal: string;
  kasir: string;
  metode: string;
  items: Array<{ nama: string; qty: number; harga: number; subtotal: number }>;
  total: number;
  dibayar?: number;
}

export default function ReceiptThermal({
  receipt,
  onClose,
}: {
  receipt: ThermalReceiptData;
  onClose: () => void;
}) {
  const kembalian =
    receipt.dibayar && receipt.dibayar > receipt.total ? receipt.dibayar - receipt.total : 0;

  return (
    <div className="p-6 space-y-4">
      <div className="bg-slate-50 border border-dashed border-slate-300 rounded-xl p-4 font-mono text-xs text-slate-800 space-y-2">
        <div className="text-center border-b border-dashed border-slate-300 pb-2">
          <div className="font-bold text-sm">SATE AYAM PONOROGO MAS YUDI</div>
          <div>Kawasan Pacet &amp; Mojosari, Mojokerto</div>
          <div>WA: +62 858-5012-5627</div>
        </div>

        <div className="space-y-0.5 text-[11px] border-b border-dashed border-slate-300 pb-2">
          <div className="flex justify-between">
            <span>No:</span>
            <span className="font-bold">{receipt.nomorInvoice}</span>
          </div>
          <div className="flex justify-between">
            <span>Waktu:</span>
            <span>{formatDateTime(receipt.tanggal)}</span>
          </div>
          <div className="flex justify-between">
            <span>Kasir:</span>
            <span>{receipt.kasir}</span>
          </div>
          <div className="flex justify-between">
            <span>Bayar:</span>
            <span>{receipt.metode}</span>
          </div>
        </div>

        <div className="space-y-1.5 border-b border-dashed border-slate-300 pb-2">
          {receipt.items.map((item, idx) => (
            <div key={idx}>
              <div className="font-semibold">{item.nama}</div>
              <div className="flex justify-between text-[11px]">
                <span>
                  {item.qty} x {formatRupiahNumber(item.harga)}
                </span>
                <span>Rp {formatRupiahNumber(item.subtotal)}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-1 pt-1">
          <div className="flex justify-between font-bold text-sm">
            <span>TOTAL</span>
            <span>Rp {formatRupiahNumber(receipt.total)}</span>
          </div>
          {receipt.dibayar !== undefined && receipt.dibayar > 0 && (
            <>
              <div className="flex justify-between text-[11px]">
                <span>TUNAI</span>
                <span>Rp {formatRupiahNumber(receipt.dibayar)}</span>
              </div>
              <div className="flex justify-between text-[11px]">
                <span>KEMBALI</span>
                <span>Rp {formatRupiahNumber(kembalian)}</span>
              </div>
            </>
          )}
        </div>

        <div className="text-center pt-2 text-[11px] text-slate-500">
          Terima kasih atas kunjungan Anda!
        </div>
      </div>

      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => typeof window !== "undefined" && window.print()}
          className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold"
        >
          Cetak Struk
        </button>
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-semibold transition-colors"
        >
          Transaksi Baru
        </button>
      </div>
    </div>
  );
}
