"use client";

import { useMemo, useRef, useState } from "react";
import Modal from "@/components/ui/Modal";
import {
  buildFinancialReportFilename,
  buildFinancialReportHtml,
} from "@/lib/financialReportPrint";
import type { ReportStatementData } from "@/types/order";

interface FinancialReportPrintModalProps {
  statement: ReportStatementData | null;
  onClose: () => void;
}

function PrinterIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.75}
      stroke="currentColor"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M6.72 13.829c-.24.03-.48.062-.72.096m.72-.096a42.415 42.415 0 0110.56 0m-10.56 0L6.34 18m10.94-4.171c.24.03.48.062.72.096m-.72-.096L17.66 18m0 0l.229 2.523a1.125 1.125 0 01-1.12 1.227H7.231c-.662 0-1.18-.568-1.12-1.227L6.34 18m11.318 0h1.091A2.25 2.25 0 0021 15.75V9.456c0-1.081-.768-2.015-1.837-2.175a48.055 48.055 0 00-1.913-.247M6.34 18H5.25A2.25 2.25 0 013 15.75V9.456c0-1.081.768-2.015 1.837-2.175a48.041 48.041 0 011.913-.247m10.5 0a48.536 48.536 0 00-10.5 0m10.5 0V3.375c0-.621-.504-1.125-1.125-1.125h-8.25c-.621 0-1.125.504-1.125 1.125v3.659M18 10.5h.008v.008H18V10.5zm-3 0h.008v.008H15V10.5z"
      />
    </svg>
  );
}

function CloseIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.75}
      stroke="currentColor"
      aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  );
}

function formatPeriodBadge(dari: string | null, sampai: string | null): string {
  const fmt = (ymd: string) => {
    const parts = ymd.split("-").map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return ymd;
    return new Date(parts[0], parts[1] - 1, parts[2]).toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };
  if (dari && sampai) return `${fmt(dari)} – ${fmt(sampai)}`;
  if (dari) return `Mulai ${fmt(dari)}`;
  if (sampai) return `Sampai ${fmt(sampai)}`;
  return "Seluruh Periode";
}

export default function FinancialReportPrintModal({
  statement,
  onClose,
}: FinancialReportPrintModalProps) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [includeSalesLedger, setIncludeSalesLedger] = useState(true);
  const [includeExpensesLedger, setIncludeExpensesLedger] = useState(true);
  const [includeSignature, setIncludeSignature] = useState(true);

  const html = useMemo(() => {
    if (!statement) return "";
    return buildFinancialReportHtml(statement, {
      includeSalesLedger,
      includeExpensesLedger,
      includeSignature,
    });
  }, [statement, includeSalesLedger, includeExpensesLedger, includeSignature]);

  const handlePrint = () => {
    if (!statement) return;
    const iframeWindow = iframeRef.current?.contentWindow;
    if (!iframeWindow) return;

    const prevTitle = document.title;
    const nextTitle = buildFinancialReportFilename(statement);
    let restored = false;

    const restoreTitle = () => {
      if (restored) return;
      restored = true;
      document.title = prevTitle;
      window.removeEventListener("afterprint", restoreTitle);
      try {
        iframeWindow.removeEventListener("afterprint", restoreTitle);
      } catch {
        // Ignore cross-frame cleanup errors
      }
    };

    document.title = nextTitle;
    window.addEventListener("afterprint", restoreTitle);
    try {
      iframeWindow.addEventListener("afterprint", restoreTitle);
    } catch {
      // Ignore listener attachment errors
    }

    iframeWindow.focus();
    iframeWindow.print();

    window.setTimeout(restoreTitle, 2000);
  };

  return (
    <Modal
      open={Boolean(statement)}
      onClose={onClose}
      labelledBy="financial-print-modal-title"
      maxWidthClass="max-w-5xl max-h-[92vh] overflow-hidden"
    >
      {statement ? (
        <div className="flex flex-col max-h-[92vh]">
          {/* Modal Header */}
          <div className="px-5 py-3.5 border-b border-neutral-200 bg-white flex items-center justify-between gap-3 shrink-0">
            <div className="flex flex-wrap items-center gap-2.5 min-w-0">
              <h2
                id="financial-print-modal-title"
                className="text-sm sm:text-base font-semibold text-neutral-950"
              >
                Pratinjau Laporan Keuangan (A4)
              </h2>
              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-neutral-100 border border-neutral-200/80 text-[11px] font-medium text-neutral-600 tabular-nums">
                {formatPeriodBadge(statement.summary.dari, statement.summary.sampai)}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pratinjau"
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 transition-colors cursor-pointer shrink-0"
            >
              <CloseIcon className="w-4 h-4" />
            </button>
          </div>

          {/* Print Options Toolbar */}
          <div className="px-5 py-3 border-b border-neutral-200 bg-neutral-50 flex flex-col md:flex-row md:items-center md:justify-between gap-3 shrink-0">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-neutral-700">
              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeSalesLedger}
                  onChange={(e) => setIncludeSalesLedger(e.target.checked)}
                  className="rounded border-neutral-300"
                />
                <span>
                  Lampiran Penjualan{" "}
                  <span className="text-neutral-400 tabular-nums">
                    ({statement.salesLedger.length})
                  </span>
                </span>
              </label>

              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeExpensesLedger}
                  onChange={(e) => setIncludeExpensesLedger(e.target.checked)}
                  className="rounded border-neutral-300"
                />
                <span>
                  Lampiran Pengeluaran{" "}
                  <span className="text-neutral-400 tabular-nums">
                    ({statement.expensesLedger.length})
                  </span>
                </span>
              </label>

              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeSignature}
                  onChange={(e) => setIncludeSignature(e.target.checked)}
                  className="rounded border-neutral-300"
                />
                <span>Kolom Tanda Tangan</span>
              </label>
            </div>

            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-lg bg-neutral-950 hover:bg-neutral-800 text-white text-xs sm:text-sm font-medium shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-colors cursor-pointer shrink-0"
            >
              <PrinterIcon className="w-4 h-4" />
              <span>Cetak / Simpan PDF</span>
            </button>
          </div>

          {/* Isolated A4 Document Preview */}
          <div className="bg-neutral-200/75 p-4 sm:p-5 overflow-auto flex-1">
            <iframe
              ref={iframeRef}
              title="Pratinjau Laporan Keuangan A4"
              srcDoc={html}
              sandbox="allow-same-origin allow-modals"
              className="w-full h-[68vh] min-h-[460px] bg-white rounded-md shadow-md border border-neutral-300"
            />
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
