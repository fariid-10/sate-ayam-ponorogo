"use client";

import { useRef, useState } from "react";
import { formatDateTime, formatRupiahNumber } from "@/components/ui/Table";

export interface ThermalReceiptData {
  judulStruk?: string;
  nomorInvoice: string;
  tanggal: string;
  kasir: string;
  metode: string;
  pelanggan?: string;
  infoLokasi?: string;
  tipePesanan?: string;
  namaPelanggan?: string | null;
  catatan?: string;
  items: Array<{ nama: string; qty: number; harga: number; subtotal: number }>;
  total: number;
  dibayar?: number;
  isReprint?: boolean;
}

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildThermalHtml(receipt: ThermalReceiptData, widthMm: 58 | 80): string {
  const title = receipt.isReprint
    ? `${receipt.judulStruk || "STRUK PENJUALAN"} (COPY / CETAK ULANG)`
    : receipt.judulStruk || "STRUK PENJUALAN";
  const kembalian =
    receipt.dibayar && receipt.dibayar > receipt.total ? receipt.dibayar - receipt.total : 0;

  const itemsHtml = receipt.items
    .map(
      (item) => `
      <div class="item">
        <div class="item-name">${escapeHtml(item.nama)}</div>
        <div class="row sub">
          <span>${item.qty} x ${escapeHtml(formatRupiahNumber(item.harga))}</span>
          <span>Rp ${escapeHtml(formatRupiahNumber(item.subtotal))}</span>
        </div>
      </div>`
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}-${escapeHtml(receipt.nomorInvoice)}</title>
  <style>
    @page {
      size: ${widthMm}mm auto;
      margin: 2mm;
    }
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      color: #000000;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: ${widthMm === 58 ? "10px" : "11.5px"};
      line-height: 1.35;
    }
    .paper {
      width: 100%;
      padding: 2mm 1mm 4mm 1mm;
    }
    .center { text-align: center; }
    .bold { font-weight: 700; }
    .sep {
      border-top: 1px dashed #333;
      margin: 6px 0;
    }
    .row {
      display: flex;
      justify-content: space-between;
      gap: 6px;
    }
    .sub { font-size: 0.92em; color: #222; }
    .item { margin-bottom: 4px; }
    .item-name { font-weight: 700; word-break: break-word; }
    .total { font-size: 1.15em; font-weight: 700; }
    .note { font-size: 0.9em; margin-top: 4px; word-break: break-word; }
  </style>
</head>
<body>
  <div class="paper">
    <div class="center">
      <div class="bold" style="font-size:1.1em">SATE AYAM PONOROGO MAS YUDI</div>
      <div class="sub">Kawasan Pacet &amp; Mojosari, Mojokerto</div>
      <div class="sub">WA: +62 858-5012-5627</div>
      <div class="bold" style="margin-top:4px">${escapeHtml(title)}</div>
    </div>
    <div class="sep"></div>
    <div class="row"><span>No</span><span class="bold">${escapeHtml(receipt.nomorInvoice)}</span></div>
    <div class="row"><span>Waktu</span><span>${escapeHtml(formatDateTime(receipt.tanggal))}</span></div>
    <div class="row"><span>Kasir</span><span>${escapeHtml(receipt.kasir)}</span></div>
    <div class="row"><span>Bayar</span><span>${escapeHtml(receipt.metode)}</span></div>
    ${receipt.pelanggan ? `<div class="row"><span>Pemesan</span><span>${escapeHtml(receipt.pelanggan)}</span></div>` : ""}
    ${receipt.infoLokasi ? `<div class="row"><span>Info</span><span>${escapeHtml(receipt.infoLokasi)}</span></div>` : ""}
    <div class="sep"></div>
    ${itemsHtml}
    <div class="sep"></div>
    <div class="row total"><span>TOTAL</span><span>Rp ${escapeHtml(formatRupiahNumber(receipt.total))}</span></div>
    ${
      receipt.dibayar !== undefined && receipt.dibayar > 0
        ? `
          <div class="row sub"><span>TUNAI</span><span>Rp ${escapeHtml(formatRupiahNumber(receipt.dibayar))}</span></div>
          <div class="row sub"><span>KEMBALI</span><span>Rp ${escapeHtml(formatRupiahNumber(kembalian))}</span></div>
        `
        : ""
    }
    ${receipt.catatan ? `<div class="note">Catatan: ${escapeHtml(receipt.catatan)}</div>` : ""}
    <div class="sep"></div>
    <div class="center sub">Terima kasih atas kunjungan Anda!</div>
  </div>
</body>
</html>`;
}

export default function ReceiptThermal({
  receipt,
  onClose,
  primaryActionLabel = "Transaksi Baru",
}: {
  receipt: ThermalReceiptData;
  onClose: () => void;
  primaryActionLabel?: string;
}) {
  const [paperWidth, setPaperWidth] = useState<58 | 80>(58);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  const kembalian =
    receipt.dibayar && receipt.dibayar > receipt.total ? receipt.dibayar - receipt.total : 0;

  const handleIsolatedPrint = () => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    win.focus();
    win.print();
  };

  const printHtml = buildThermalHtml(receipt, paperWidth);

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-600">
          Ukuran Kertas Thermal
        </span>
        <div className="inline-flex rounded-lg border border-slate-300 bg-slate-100 p-0.5 text-[11px] font-semibold">
          <button
            type="button"
            onClick={() => setPaperWidth(58)}
            className={`px-2.5 py-1 rounded-md cursor-pointer ${
              paperWidth === 58 ? "bg-white text-slate-900 shadow-2xs" : "text-slate-600"
            }`}
          >
            58mm
          </button>
          <button
            type="button"
            onClick={() => setPaperWidth(80)}
            className={`px-2.5 py-1 rounded-md cursor-pointer ${
              paperWidth === 80 ? "bg-white text-slate-900 shadow-2xs" : "text-slate-600"
            }`}
          >
            80mm
          </button>
        </div>
      </div>

      <div className="bg-slate-50 border border-dashed border-slate-300 rounded-xl p-4 font-mono text-xs text-slate-800 space-y-2">
        <div className="text-center border-b border-dashed border-slate-300 pb-2">
          <div className="font-bold text-sm">SATE AYAM PONOROGO MAS YUDI</div>
          <div>Kawasan Pacet &amp; Mojosari, Mojokerto</div>
          <div>WA: +62 858-5012-5627</div>
          {receipt.judulStruk && (
            <div className="mt-1 font-bold text-[11px] uppercase tracking-wider text-slate-900">
              {receipt.judulStruk}
            </div>
          )}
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
          {receipt.pelanggan && (
            <div className="flex justify-between">
              <span>Pemesan:</span>
              <span className="font-semibold">{receipt.pelanggan}</span>
            </div>
          )}
          {receipt.infoLokasi && (
            <div className="flex justify-between gap-2">
              <span>Info:</span>
              <span className="text-right">{receipt.infoLokasi}</span>
            </div>
          )}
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
          {receipt.catatan && (
            <div className="text-[11px] text-slate-600 pt-1">
              Catatan: {receipt.catatan}
            </div>
          )}
        </div>

        <div className="text-center pt-2 text-[11px] text-slate-500">
          Terima kasih atas kunjungan Anda!
        </div>
      </div>

      {/* Hidden isolated iframe for clean thermal printing */}
      <iframe
        ref={iframeRef}
        title="Struk Thermal"
        srcDoc={printHtml}
        sandbox="allow-same-origin allow-modals"
        className="w-0 h-0 border-0 fixed -left-[9999px] -top-[9999px]"
      />

      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={handleIsolatedPrint}
          className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
        >
          Cetak Struk ({paperWidth}mm)
        </button>
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-semibold transition-colors cursor-pointer"
        >
          {primaryActionLabel}
        </button>
      </div>
    </div>
  );
}
