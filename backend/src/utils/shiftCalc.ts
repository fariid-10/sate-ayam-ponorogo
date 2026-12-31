/**
 * Single Source of Truth for Cashier Shift Cash Calculation & Reconciliation.
 *
 * Formula:
 *   kas_seharusnya = modal_awal + total_penjualan_tunai - total_kas_keluar
 *   selisih        = setoran_fisik - kas_seharusnya
 */
export interface ShiftCashInput {
  modalAwal: number;
  cashSales: number;
  nonCashSales: number;
  pettyCashTotal: number;
  kasAkhirFisik: number | null;
}

export interface ShiftCashSummary {
  modalAwal: number;
  cashSales: number;
  nonCashSales: number;
  totalSales: number;
  pettyCashTotal: number;
  expectedCash: number;
  kasAkhirFisik: number | null;
  variance: number | null;
  discrepancy: number | null;
}

export function calculateShiftCashSummary(input: ShiftCashInput): ShiftCashSummary {
  const modalAwal = Math.round(Number(input.modalAwal || 0));
  const cashSales = Math.round(Number(input.cashSales || 0));
  const nonCashSales = Math.round(Number(input.nonCashSales || 0));
  const pettyCashTotal = Math.round(Number(input.pettyCashTotal || 0));
  const totalSales = cashSales + nonCashSales;
  const expectedCash = modalAwal + cashSales - pettyCashTotal;
  const kasAkhirFisik =
    input.kasAkhirFisik !== null && input.kasAkhirFisik !== undefined
      ? Math.round(Number(input.kasAkhirFisik))
      : null;
  const variance = kasAkhirFisik !== null ? kasAkhirFisik - expectedCash : null;

  return {
    modalAwal,
    cashSales,
    nonCashSales,
    totalSales,
    pettyCashTotal,
    expectedCash,
    kasAkhirFisik,
    variance,
    discrepancy: variance,
  };
}

export function formatAccountCode(role: "admin" | "kasir", seqNumber: number): string {
  const prefix = role === "admin" ? "ADM" : "KSR";
  return `${prefix}-${String(Math.max(1, seqNumber)).padStart(2, "0")}`;
}
