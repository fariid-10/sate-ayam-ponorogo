import type { PaymentMethod, ReportStatementData } from "@/types/order";

export interface FinancialReportPrintOptions {
  includeSalesLedger: boolean;
  includeExpensesLedger: boolean;
  includeSignature: boolean;
}

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatNumberId(amount: number): string {
  return Math.round(amount).toLocaleString("id-ID");
}

function formatRp(amount: number): string {
  if (amount < 0) {
    return `(Rp ${formatNumberId(Math.abs(amount))})`;
  }
  return `Rp ${formatNumberId(amount)}`;
}

function formatRpDeduction(amount: number): string {
  if (amount <= 0) return "Rp 0";
  return `(Rp ${formatNumberId(amount)})`;
}

function formatPct(value: number): string {
  return `${value.toLocaleString("id-ID", { maximumFractionDigits: 1 })}%`;
}

function formatDateId(dateStr: string | null | undefined): string {
  if (!dateStr) return "Semua Periode";
  const ymd = dateStr.slice(0, 10);
  const parts = ymd.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateStr;
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatDateLongId(dateStr: string): string {
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function formatDateTimeId(isoStr: string): string {
  const date = new Date(isoStr);
  if (Number.isNaN(date.getTime())) return isoStr;
  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function buildFinancialReportFilename(statement: ReportStatementData): string {
  const fromPart = statement.summary.dari || "awal";
  const toPart = statement.summary.sampai || "akhir";
  const raw = `Laporan-Keuangan-${fromPart}-sd-${toPart}`;
  return raw.replace(/[^a-zA-Z0-9_-]/g, "-");
}

export function buildFinancialReportHtml(
  statement: ReportStatementData,
  options: FinancialReportPrintOptions
): string {
  const { summary, store, printedBy, documentNumber, generatedAt, allProducts, salesLedger, expensesLedger } = statement;
  const periodLabel =
    summary.dari && summary.sampai
      ? `${formatDateId(summary.dari)} s.d. ${formatDateId(summary.sampai)}`
      : summary.dari
        ? `Mulai ${formatDateId(summary.dari)}`
        : summary.sampai
          ? `Sampai ${formatDateId(summary.sampai)}`
          : "Seluruh Periode";

  const methods: PaymentMethod[] = ["Tunai", "QRIS", "Transfer"];
  const totalPaymentTx = methods.reduce((acc, m) => acc + summary.paymentBreakdown[m].transaksi, 0);

  const expenseRowsInPnl =
    summary.expenseByCategory.length > 0
      ? summary.expenseByCategory
          .map((cat, idx) => {
            const code = String(601 + idx);
            return `
              <tr>
                <td class="col-code">${escapeHtml(code)}</td>
                <td class="indent">Beban ${escapeHtml(cat.kategori)}</td>
                <td class="muted">${cat.count} catatan</td>
                <td class="num">${escapeHtml(formatRpDeduction(cat.total))}</td>
              </tr>`;
          })
          .join("")
      : `
          <tr>
            <td class="col-code muted">601</td>
            <td class="indent muted">Tidak ada pengeluaran kas tercatat pada periode ini</td>
            <td class="muted">0 catatan</td>
            <td class="num muted">Rp 0</td>
          </tr>`;

  const paymentRowsHtml = methods
    .map((m) => {
      const row = summary.paymentBreakdown[m];
      const pct = summary.totalRevenue > 0 ? row.persentase : 0;
      return `
        <tr>
          <td>${escapeHtml(m)}</td>
          <td class="num">${formatNumberId(row.transaksi)}</td>
          <td class="num">${escapeHtml(formatPct(pct))}</td>
          <td class="num">${escapeHtml(formatRp(row.total))}</td>
        </tr>`;
    })
    .join("");

  const expenseCategoryTotalCount = summary.expenseByCategory.reduce((acc, c) => acc + c.count, 0);
  const expenseCategoryRowsHtml =
    summary.expenseByCategory.length > 0
      ? summary.expenseByCategory
          .map((cat, idx) => {
            const pct = summary.totalExpense > 0 ? (cat.total / summary.totalExpense) * 100 : 0;
            return `
              <tr>
                <td class="col-no">${idx + 1}</td>
                <td>${escapeHtml(cat.kategori)}</td>
                <td class="num">${formatNumberId(cat.count)}</td>
                <td class="num">${escapeHtml(formatPct(pct))}</td>
                <td class="num">${escapeHtml(formatRp(cat.total))}</td>
              </tr>`;
          })
          .join("")
      : `
          <tr>
            <td colspan="5" class="empty-cell">Belum ada catatan pengeluaran pada periode ini.</td>
          </tr>`;

  const totalProdQty = allProducts.reduce((acc, p) => acc + p.qty, 0);
  const totalProdOmzet = allProducts.reduce((acc, p) => acc + p.omzet, 0);
  const totalProdHpp = allProducts.reduce((acc, p) => acc + p.hpp, 0);
  const totalProdGross = allProducts.reduce((acc, p) => acc + p.labaKotor, 0);
  const totalProdMarginPct = totalProdOmzet > 0 ? (totalProdGross / totalProdOmzet) * 100 : 0;

  const productRowsHtml =
    allProducts.length > 0
      ? allProducts
          .map((p, idx) => {
            const marginPct = p.omzet > 0 ? (p.labaKotor / p.omzet) * 100 : 0;
            return `
              <tr>
                <td class="col-no">${idx + 1}</td>
                <td>${escapeHtml(p.nama_produk)}</td>
                <td>${escapeHtml(p.kategori)}</td>
                <td class="num">${formatNumberId(p.qty)}</td>
                <td class="num">${escapeHtml(formatRp(p.omzet))}</td>
                <td class="num">${escapeHtml(formatRp(p.hpp))}</td>
                <td class="num ${p.labaKotor < 0 ? "neg" : ""}">${escapeHtml(formatRp(p.labaKotor))}</td>
                <td class="num ${marginPct < 0 ? "neg" : ""}">${escapeHtml(formatPct(marginPct))}</td>
              </tr>`;
          })
          .join("")
      : `
          <tr>
            <td colspan="8" class="empty-cell">Belum ada data penjualan produk pada periode ini.</td>
          </tr>`;

  const salesLedgerTotal = salesLedger.reduce((acc, s) => acc + s.totalPemasukan, 0);
  const salesLedgerHtml = options.includeSalesLedger
    ? `
      <section class="section page-break">
        <div class="section-header">
          <h2>LAMPIRAN A — RINCIAN TRANSAKSI PENJUALAN</h2>
          <span class="section-meta">${formatNumberId(salesLedger.length)} invoice</span>
        </div>
        <table class="fin-table compact">
          <thead>
            <tr>
              <th class="col-no">No</th>
              <th class="col-date">Tanggal</th>
              <th class="col-inv">No. Invoice</th>
              <th class="col-method">Metode</th>
              <th class="col-op">Kasir</th>
              <th>Rincian Item</th>
              <th class="num col-amount">Total (Rp)</th>
            </tr>
          </thead>
          <tbody>
            ${
              salesLedger.length > 0
                ? salesLedger
                    .map((s, idx) => {
                      const detailParts = [s.itemsSummary || `${s.totalQty} item`];
                      if (s.catatan) detailParts.push(`Catatan: ${s.catatan}`);
                      return `
                        <tr>
                          <td class="col-no">${idx + 1}</td>
                          <td class="nowrap">${escapeHtml(formatDateId(s.tanggalTransaksi))}</td>
                          <td class="nowrap mono">${escapeHtml(s.nomorInvoice)}</td>
                          <td class="nowrap">${escapeHtml(s.metodePembayaran)}</td>
                          <td>${escapeHtml(s.operator)}</td>
                          <td class="wrap-text">${escapeHtml(detailParts.join(" — "))}</td>
                          <td class="num nowrap">${escapeHtml(formatRp(s.totalPemasukan))}</td>
                        </tr>`;
                    })
                    .join("")
                : `
                    <tr>
                      <td colspan="7" class="empty-cell">Tidak ada transaksi penjualan pada periode ini.</td>
                    </tr>`
            }
          </tbody>
          <tfoot>
            <tr class="total-row">
              <td colspan="6">TOTAL PENJUALAN (${formatNumberId(salesLedger.length)} invoice)</td>
              <td class="num nowrap">${escapeHtml(formatRp(salesLedgerTotal))}</td>
            </tr>
          </tfoot>
        </table>
      </section>`
    : "";

  const expensesLedgerTotal = expensesLedger.reduce((acc, e) => acc + e.nominal, 0);
  const expensesLedgerHtml = options.includeExpensesLedger
    ? `
      <section class="section${!options.includeSalesLedger ? " page-break" : ""}">
        <div class="section-header">
          <h2>LAMPIRAN B — RINCIAN PENGELUARAN KAS</h2>
          <span class="section-meta">${formatNumberId(expensesLedger.length)} catatan</span>
        </div>
        <table class="fin-table compact">
          <thead>
            <tr>
              <th class="col-no">No</th>
              <th class="col-date">Tanggal</th>
              <th>Nama Pengeluaran</th>
              <th class="col-cat">Kategori</th>
              <th class="col-op">Operator</th>
              <th>Keterangan</th>
              <th class="num col-amount">Nominal (Rp)</th>
            </tr>
          </thead>
          <tbody>
            ${
              expensesLedger.length > 0
                ? expensesLedger
                    .map(
                      (e, idx) => `
                        <tr>
                          <td class="col-no">${idx + 1}</td>
                          <td class="nowrap">${escapeHtml(formatDateId(e.tanggalPengeluaran))}</td>
                          <td class="wrap-text">${escapeHtml(e.namaPengeluaran)}</td>
                          <td class="nowrap">${escapeHtml(e.kategori)}</td>
                          <td>${escapeHtml(e.operator)}</td>
                          <td class="wrap-text muted">${escapeHtml(e.keterangan || "-")}</td>
                          <td class="num nowrap">${escapeHtml(formatRp(e.nominal))}</td>
                        </tr>`
                    )
                    .join("")
                : `
                    <tr>
                      <td colspan="7" class="empty-cell">Tidak ada catatan pengeluaran kas pada periode ini.</td>
                    </tr>`
            }
          </tbody>
          <tfoot>
            <tr class="total-row">
              <td colspan="6">TOTAL PENGELUARAN KAS (${formatNumberId(expensesLedger.length)} catatan)</td>
              <td class="num nowrap">${escapeHtml(formatRp(expensesLedgerTotal))}</td>
            </tr>
          </tfoot>
        </table>
      </section>`
    : "";

  const signatureHtml = options.includeSignature
    ? `
      <section class="signature-block">
        <div class="sig-col">
          <div class="sig-role">Disiapkan Oleh,</div>
          <div class="sig-space"></div>
          <div class="sig-name">${escapeHtml(printedBy.name)}</div>
          <div class="sig-sub">Admin / Penyusun Laporan</div>
          <div class="sig-date">Tanggal: ${escapeHtml(formatDateLongId(generatedAt))}</div>
        </div>
        <div class="sig-col">
          <div class="sig-role">Mengetahui / Menyetujui,</div>
          <div class="sig-space"></div>
          <div class="sig-name">( ________________________ )</div>
          <div class="sig-sub">Pemilik Usaha</div>
          <div class="sig-date">Tanggal: ________________________</div>
        </div>
      </section>`
    : "";

  const storeContactLine = [store.address, store.phone ? `Telp/WA: ${store.phone}` : ""]
    .filter(Boolean)
    .map(escapeHtml)
    .join(" | ");

  const safeTitle = escapeHtml(buildFinancialReportFilename(statement));

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>${safeTitle}</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 14mm 15mm 16mm 15mm;
    }

    * {
      box-sizing: border-box;
    }

    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      color: #111827;
      font-family: Inter, "Segoe UI", Arial, Helvetica, sans-serif;
      font-size: 9.5pt;
      line-height: 1.4;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    .doc {
      width: 100%;
      max-width: 180mm;
      margin: 0 auto;
    }

    @media screen {
      body {
        padding: 16mm 14mm;
      }
    }

    @media print {
      body {
        padding: 0;
      }
      .doc {
        max-width: none;
      }
    }

    /* Kop Laporan Resmi */
    .letterhead {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
      padding-bottom: 10px;
      border-bottom: 3px double #111827;
      margin-bottom: 12px;
    }

    .lh-left {
      flex: 1;
      min-width: 0;
    }

    .store-name {
      font-size: 13.5pt;
      font-weight: 700;
      letter-spacing: -0.01em;
      margin: 0 0 3px 0;
      color: #111827;
    }

    .store-meta {
      font-size: 8pt;
      color: #4b5563;
      margin: 0;
    }

    .lh-right {
      text-align: right;
      flex-shrink: 0;
    }

    .doc-title {
      font-size: 11pt;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      margin: 0 0 3px 0;
      color: #111827;
    }

    .doc-sub {
      font-size: 8pt;
      color: #374151;
      margin: 0;
      font-variant-numeric: tabular-nums;
    }

    /* Kotak Metadata Ringkas */
    .meta-grid {
      width: 100%;
      border-collapse: collapse;
      border: 1px solid #cbd5e1;
      background: #f9fafb;
      margin-bottom: 14px;
      font-size: 8pt;
    }

    .meta-grid td {
      padding: 5px 8px;
      border: 1px solid #e5e7eb;
      vertical-align: top;
    }

    .meta-label {
      color: #6b7280;
      text-transform: uppercase;
      font-size: 7pt;
      letter-spacing: 0.04em;
      display: block;
      margin-bottom: 1px;
    }

    .meta-val {
      color: #111827;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
    }

    /* Bagian & Tabel Keuangan */
    .section {
      margin-bottom: 16px;
      break-inside: auto;
    }

    .page-break {
      break-before: page;
      page-break-before: always;
    }

    .section-header {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      border-bottom: 1.5px solid #111827;
      padding-bottom: 3px;
      margin-bottom: 6px;
      break-after: avoid;
      page-break-after: avoid;
    }

    .section-header h2 {
      font-size: 9pt;
      font-weight: 700;
      letter-spacing: 0.03em;
      text-transform: uppercase;
      margin: 0;
      color: #111827;
    }

    .section-meta {
      font-size: 7.5pt;
      color: #4b5563;
      font-variant-numeric: tabular-nums;
    }

    table.fin-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 8.5pt;
      font-variant-numeric: tabular-nums;
    }

    table.fin-table.compact {
      font-size: 7.5pt;
    }

    table.fin-table thead {
      display: table-header-group;
    }

    table.fin-table tr {
      break-inside: avoid;
      page-break-inside: avoid;
    }

    table.fin-table th {
      background: #f3f4f6;
      color: #111827;
      font-weight: 700;
      text-align: left;
      padding: 6px 8px;
      border-top: 1px solid #111827;
      border-bottom: 1px solid #111827;
      border-left: 1px solid #cbd5e1;
      border-right: 1px solid #cbd5e1;
      font-size: 7.5pt;
      text-transform: uppercase;
      letter-spacing: 0.03em;
    }

    table.fin-table td {
      padding: 5px 8px;
      border: 1px solid #d1d5db;
      vertical-align: top;
    }

    table.fin-table.compact th,
    table.fin-table.compact td {
      padding: 4px 6px;
    }

    .group-row td {
      background: #f9fafb;
      font-weight: 700;
      color: #111827;
      text-transform: uppercase;
      font-size: 7.75pt;
      letter-spacing: 0.03em;
    }

    .subtotal-row td {
      background: #f9fafb;
      font-weight: 600;
      border-top: 1px solid #6b7280;
      border-bottom: 1px solid #6b7280;
    }

    .highlight-row td {
      background: #f3f4f6;
      font-weight: 700;
      border-top: 1.25px solid #111827;
      border-bottom: 1.25px solid #111827;
    }

    .grand-total-row td {
      background: #e5e7eb;
      font-weight: 700;
      font-size: 9pt;
      border-top: 1.5px solid #111827;
      border-bottom: 3px double #111827;
      padding-top: 7px;
      padding-bottom: 7px;
    }

    .total-row td {
      background: #f3f4f6;
      font-weight: 700;
      border-top: 1.5px solid #111827;
      border-bottom: 2px solid #111827;
    }

    .num {
      text-align: right;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }

    .col-code {
      width: 54px;
      text-align: center;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }

    .col-no {
      width: 34px;
      text-align: center;
      font-variant-numeric: tabular-nums;
    }

    .col-date {
      width: 78px;
      white-space: nowrap;
    }

    .col-inv {
      width: 108px;
      white-space: nowrap;
    }

    .col-method {
      width: 58px;
      white-space: nowrap;
    }

    .col-cat {
      width: 82px;
      white-space: nowrap;
    }

    .col-op {
      width: 76px;
    }

    .col-amount {
      width: 108px;
    }

    .indent {
      padding-left: 18px !important;
    }

    .nowrap {
      white-space: nowrap;
    }

    .mono {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 7pt;
    }

    .wrap-text {
      word-break: break-word;
    }

    .muted {
      color: #6b7280;
    }

    .neg {
      color: #991b1b;
    }

    .empty-cell {
      text-align: center;
      color: #6b7280;
      font-style: italic;
      padding: 12px 8px !important;
    }

    .footnote {
      margin-top: 6px;
      font-size: 7.25pt;
      color: #4b5563;
      line-height: 1.45;
      border-left: 2px solid #9ca3af;
      padding-left: 8px;
    }

    /* Tanda Tangan */
    .signature-block {
      display: flex;
      justify-content: space-between;
      gap: 40px;
      margin-top: 26px;
      break-inside: avoid;
      page-break-inside: avoid;
    }

    .sig-col {
      flex: 1;
      text-align: center;
      font-size: 8.5pt;
    }

    .sig-role {
      font-weight: 600;
      color: #111827;
    }

    .sig-space {
      height: 52px;
    }

    .sig-name {
      font-weight: 700;
      color: #111827;
    }

    .sig-sub {
      font-size: 7.5pt;
      color: #4b5563;
      margin-top: 1px;
    }

    .sig-date {
      font-size: 7.5pt;
      color: #6b7280;
      margin-top: 4px;
    }

    /* Footer */
    .doc-footer {
      margin-top: 18px;
      padding-top: 6px;
      border-top: 1px solid #d1d5db;
      display: flex;
      justify-content: space-between;
      font-size: 7pt;
      color: #6b7280;
      break-inside: avoid;
    }
  </style>
</head>
<body>
  <div class="doc">
    <!-- Kop Surat Resmi -->
    <header class="letterhead">
      <div class="lh-left">
        <h1 class="store-name">${escapeHtml(store.name)}</h1>
        ${storeContactLine ? `<p class="store-meta">${storeContactLine}</p>` : ""}
      </div>
      <div class="lh-right">
        <div class="doc-title">Laporan Keuangan &amp; Laba Rugi</div>
        <p class="doc-sub">No. Dokumen: <strong>${escapeHtml(documentNumber)}</strong></p>
        <p class="doc-sub">Periode: ${escapeHtml(periodLabel)} | Mata Uang: IDR</p>
      </div>
    </header>

    <!-- Metadata Ringkas -->
    <table class="meta-grid">
      <tr>
        <td style="width:28%">
          <span class="meta-label">Periode Laporan</span>
          <span class="meta-val">${escapeHtml(periodLabel)}</span>
        </td>
        <td style="width:24%">
          <span class="meta-label">Tanggal Cetak</span>
          <span class="meta-val">${escapeHtml(formatDateTimeId(generatedAt))}</span>
        </td>
        <td style="width:24%">
          <span class="meta-label">Disiapkan Oleh</span>
          <span class="meta-val">${escapeHtml(printedBy.name)}</span>
        </td>
        <td style="width:24%">
          <span class="meta-label">Volume Pencatatan</span>
          <span class="meta-val">${formatNumberId(summary.salesCount)} Invoice &middot; ${formatNumberId(summary.expensesCount)} Biaya</span>
        </td>
      </tr>
    </table>

    <!-- Bagian I: Laporan Laba Rugi & Arus Kas -->
    <section class="section">
      <div class="section-header">
        <h2>I. Laporan Laba Rugi &amp; Arus Kas</h2>
        <span class="section-meta">Dinyatakan dalam Rupiah (IDR)</span>
      </div>
      <table class="fin-table">
        <thead>
          <tr>
            <th class="col-code">Kode</th>
            <th>Uraian Akun</th>
            <th style="width:120px">Catatan</th>
            <th class="num" style="width:140px">Jumlah (Rp)</th>
          </tr>
        </thead>
        <tbody>
          <tr class="group-row">
            <td class="col-code">400</td>
            <td colspan="3">Pendapatan Usaha</td>
          </tr>
          <tr>
            <td class="col-code">401</td>
            <td class="indent">Pendapatan Penjualan (Tunai, QRIS, Transfer)</td>
            <td class="muted">${formatNumberId(summary.salesCount)} invoice</td>
            <td class="num">${escapeHtml(formatRp(summary.totalRevenue))}</td>
          </tr>
          <tr class="subtotal-row">
            <td class="col-code"></td>
            <td>Total Pendapatan Usaha</td>
            <td></td>
            <td class="num">${escapeHtml(formatRp(summary.totalRevenue))}</td>
          </tr>

          <tr class="group-row">
            <td class="col-code">500</td>
            <td colspan="3">Harga Pokok Penjualan (Estimasi BOM)</td>
          </tr>
          <tr>
            <td class="col-code">501</td>
            <td class="indent">Estimasi HPP Bahan Baku Terjual</td>
            <td class="muted">Resep (BOM)</td>
            <td class="num">${escapeHtml(formatRpDeduction(summary.estimatedHpp))}</td>
          </tr>
          <tr class="highlight-row">
            <td class="col-code"></td>
            <td>LABA KOTOR (GROSS PROFIT)</td>
            <td class="muted">Margin ${escapeHtml(formatPct(summary.grossMarginPct))}</td>
            <td class="num ${summary.grossProfit < 0 ? "neg" : ""}">${escapeHtml(formatRp(summary.grossProfit))}</td>
          </tr>

          <tr class="group-row">
            <td class="col-code">600</td>
            <td colspan="3">Beban Operasional &amp; Pengeluaran Kas</td>
          </tr>
          ${expenseRowsInPnl}
          <tr class="subtotal-row">
            <td class="col-code"></td>
            <td>Total Pengeluaran Kas</td>
            <td class="muted">${formatNumberId(summary.expensesCount)} catatan</td>
            <td class="num">${escapeHtml(formatRpDeduction(summary.totalExpense))}</td>
          </tr>

          <tr class="grand-total-row">
            <td class="col-code"></td>
            <td>LABA BERSIH ARUS KAS (Pendapatan &minus; Pengeluaran Kas)</td>
            <td>Margin ${escapeHtml(formatPct(summary.netMarginPct))}</td>
            <td class="num ${summary.netProfit < 0 ? "neg" : ""}">${escapeHtml(formatRp(summary.netProfit))}</td>
          </tr>
        </tbody>
      </table>
      <p class="footnote">
        <strong>Catatan Basis Akuntansi:</strong> <em>Laba Kotor</em> dihitung dari Total Pendapatan dikurangi Estimasi HPP resep (BOM) produk terjual.
        <em>Laba Bersih Arus Kas</em> dihitung dari Total Pendapatan dikurangi seluruh Pengeluaran Kas aktual pada periode yang sama agar tidak terjadi pencatatan ganda dengan pembelian bahan baku.
      </p>
    </section>

    <!-- Bagian II: Rekapitulasi Penerimaan per Metode Pembayaran -->
    <section class="section">
      <div class="section-header">
        <h2>II. Rekapitulasi Penerimaan per Metode Pembayaran</h2>
        <span class="section-meta">${formatNumberId(totalPaymentTx)} transaksi</span>
      </div>
      <table class="fin-table">
        <thead>
          <tr>
            <th>Metode Pembayaran</th>
            <th class="num" style="width:120px">Jumlah Transaksi</th>
            <th class="num" style="width:100px">Proporsi (%)</th>
            <th class="num" style="width:150px">Total Penerimaan (Rp)</th>
          </tr>
        </thead>
        <tbody>
          ${paymentRowsHtml}
        </tbody>
        <tfoot>
          <tr class="total-row">
            <td>TOTAL PENERIMAAN</td>
            <td class="num">${formatNumberId(totalPaymentTx)}</td>
            <td class="num">${escapeHtml(formatPct(summary.totalRevenue > 0 ? 100 : 0))}</td>
            <td class="num">${escapeHtml(formatRp(summary.totalRevenue))}</td>
          </tr>
        </tfoot>
      </table>
    </section>

    <!-- Bagian III: Rekapitulasi Pengeluaran per Kategori -->
    <section class="section">
      <div class="section-header">
        <h2>III. Rekapitulasi Pengeluaran per Kategori</h2>
        <span class="section-meta">${formatNumberId(summary.expenseByCategory.length)} kategori</span>
      </div>
      <table class="fin-table">
        <thead>
          <tr>
            <th class="col-no">No</th>
            <th>Kategori Pengeluaran</th>
            <th class="num" style="width:120px">Jumlah Catatan</th>
            <th class="num" style="width:100px">Proporsi (%)</th>
            <th class="num" style="width:150px">Total Pengeluaran (Rp)</th>
          </tr>
        </thead>
        <tbody>
          ${expenseCategoryRowsHtml}
        </tbody>
        <tfoot>
          <tr class="total-row">
            <td colspan="2">TOTAL PENGELUARAN</td>
            <td class="num">${formatNumberId(expenseCategoryTotalCount)}</td>
            <td class="num">${escapeHtml(formatPct(summary.totalExpense > 0 ? 100 : 0))}</td>
            <td class="num">${escapeHtml(formatRp(summary.totalExpense))}</td>
          </tr>
        </tfoot>
      </table>
    </section>

    <!-- Bagian IV: Performa Penjualan & Kontribusi Margin Produk -->
    <section class="section">
      <div class="section-header">
        <h2>IV. Performa Penjualan &amp; Kontribusi Margin Produk</h2>
        <span class="section-meta">${formatNumberId(allProducts.length)} produk terjual</span>
      </div>
      <table class="fin-table compact">
        <thead>
          <tr>
            <th class="col-no">No</th>
            <th>Nama Produk</th>
            <th class="col-cat">Kategori</th>
            <th class="num" style="width:52px">Qty</th>
            <th class="num" style="width:94px">Omzet (Rp)</th>
            <th class="num" style="width:94px">Est. HPP (Rp)</th>
            <th class="num" style="width:94px">Laba Kotor (Rp)</th>
            <th class="num" style="width:66px">Margin (%)</th>
          </tr>
        </thead>
        <tbody>
          ${productRowsHtml}
        </tbody>
        <tfoot>
          <tr class="total-row">
            <td colspan="3">TOTAL SELURUH PRODUK</td>
            <td class="num">${formatNumberId(totalProdQty)}</td>
            <td class="num">${escapeHtml(formatRp(totalProdOmzet))}</td>
            <td class="num">${escapeHtml(formatRp(totalProdHpp))}</td>
            <td class="num ${totalProdGross < 0 ? "neg" : ""}">${escapeHtml(formatRp(totalProdGross))}</td>
            <td class="num ${totalProdMarginPct < 0 ? "neg" : ""}">${escapeHtml(formatPct(totalProdMarginPct))}</td>
          </tr>
        </tfoot>
      </table>
    </section>

    ${salesLedgerHtml}
    ${expensesLedgerHtml}
    ${signatureHtml}

    <footer class="doc-footer">
      <span>${escapeHtml(store.name)} &mdash; Dokumen No. ${escapeHtml(documentNumber)}</span>
      <span>Dicetak pada ${escapeHtml(formatDateTimeId(generatedAt))} oleh ${escapeHtml(printedBy.name)}</span>
    </footer>
  </div>
</body>
</html>`;
}
