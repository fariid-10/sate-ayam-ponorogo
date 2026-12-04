"use client";

import type { ReactNode } from "react";

interface TableContainerProps {
  labelledBy?: string;
  ariaLabel?: string;
  className?: string;
  children: ReactNode;
}

export function TableWrapper({
  labelledBy,
  ariaLabel,
  className = "",
  children,
}: TableContainerProps) {
  return (
    <div
      tabIndex={0}
      role="region"
      aria-labelledby={labelledBy}
      aria-label={ariaLabel}
      className={`table-wrapper ${className}`}
    >
      {children}
    </div>
  );
}

interface PaginationBarProps {
  currentPage: number;
  lastPage: number;
  total: number;
  perPage: number;
  onPageChange: (page: number) => void;
}

export function PaginationBar({
  currentPage,
  lastPage,
  total,
  perPage,
  onPageChange,
}: PaginationBarProps) {
  if (lastPage <= 1) return null;

  const from = (currentPage - 1) * perPage + 1;
  const to = Math.min(currentPage * perPage, total);

  const pages: number[] = [];
  for (let i = Math.max(1, currentPage - 2); i <= Math.min(lastPage, currentPage + 2); i++) {
    pages.push(i);
  }

  return (
    <div className="px-5 py-3.5 border-t border-neutral-200 bg-neutral-50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-neutral-600">
      <div className="tabular-nums">
        Menampilkan <span className="font-semibold text-neutral-950">{from}</span> sampai{" "}
        <span className="font-semibold text-neutral-950">{to}</span> dari{" "}
        <span className="font-semibold text-neutral-950">{total}</span> data
      </div>
      <div className="inline-flex items-center gap-1">
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          className="px-2.5 py-1.5 rounded-md border border-neutral-300 bg-white hover:bg-neutral-100 disabled:opacity-40 disabled:cursor-not-allowed font-medium text-neutral-700"
        >
          &laquo; Sebelumnya
        </button>
        {pages.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onPageChange(p)}
            className={`px-3 py-1.5 rounded-md border font-semibold tabular-nums ${
              p === currentPage
                ? "bg-neutral-900 border-neutral-900 text-white"
                : "border-neutral-300 bg-white hover:bg-neutral-100 text-neutral-700"
            }`}
          >
            {p}
          </button>
        ))}
        <button
          type="button"
          disabled={currentPage >= lastPage}
          onClick={() => onPageChange(currentPage + 1)}
          className="px-2.5 py-1.5 rounded-md border border-neutral-300 bg-white hover:bg-neutral-100 disabled:opacity-40 disabled:cursor-not-allowed font-medium text-neutral-700"
        >
          Berikutnya &raquo;
        </button>
      </div>
    </div>
  );
}

const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

export function formatDateShort(dateInput: string | Date): string {
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return String(dateInput);
  const day = String(d.getDate()).padStart(2, "0");
  const mon = MONTHS_SHORT[d.getMonth()] || "";
  const yr = d.getFullYear();
  return `${day} ${mon} ${yr}`;
}

export function formatDateTime(dateInput: string | Date): string {
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return String(dateInput);
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${formatDateShort(d)}, ${hh}:${mm}`;
}

export function formatRupiahNumber(value: number): string {
  return Math.round(Number(value || 0)).toLocaleString("id-ID");
}

export function formatStockValue(value: number, satuan?: string): string {
  const num = Number(value || 0);
  if (satuan === "kg") {
    return num.toLocaleString("id-ID", {
      minimumFractionDigits: 3,
      maximumFractionDigits: 3,
    });
  }
  return Number.isInteger(num)
    ? num.toLocaleString("id-ID", { minimumFractionDigits: 0, maximumFractionDigits: 0 })
    : num.toLocaleString("id-ID", { minimumFractionDigits: 3, maximumFractionDigits: 3 });
}

export function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
